/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable, HttpStatus } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { toZonedTime } from 'date-fns-tz';
import { Ride } from '../entities/ride.entity';
import { Driver } from '../../drivers/entities/driver.entity';
import { Account } from '../../account/entities/account.entity';
import { NotificationsService } from '../../notifications/notifications.service';
import { RideGateway } from '../../websocket/ride.gateway';
import { LiveDashboardService } from '../../live-dashboard/live-dashboard.service';
import { GlobalParametersService } from '../../global-parameters/global-parameters.service';
import { WalletService } from '../../wallet/wallet.service';
import { FirebaseService } from '../../../core/services/firebase.service';
import { EmailService } from '../../email/email.service';
import { RideNotificationCleanupService } from './ride-notification-cleanup.service';
import { CustomException } from '../../../shared/exceptions/custom.exception';
import { MESSAGE_CODES } from '../../../shared/constants/message-codes';
import { MessageType } from '../../../shared/enums/message-type.enum';
import { RideStatus } from '../../../shared/enums/ride-status.enum';
import { DriverActiveStatus } from '../../../shared/enums/driver-active-status.enum';
import { NotificationType, NotificationCategory, NotificationPriority } from '../../../shared/enums/notification.enum';
import { PaymentMethod } from '../../../shared/enums/payment-method.enum';
import { PaymentGateway } from '../../../shared/enums/payment-gateway.enum';
import { EmailTemplateType } from '../../../shared/enums/email.enum';
import { UserRoles } from '../../../shared/enums/accouts.enum';

@Injectable()
export class RideCancellationService {
  constructor(
    @InjectRepository(Ride)
    private readonly rideRepository: Repository<Ride>,
    @InjectRepository(Driver)
    private readonly driverRepository: Repository<Driver>,
    @InjectRepository(Account)
    private readonly accountRepository: Repository<Account>,
    private readonly notificationsService: NotificationsService,
    private readonly rideGateway: RideGateway,
    private readonly liveDashboardService: LiveDashboardService,
    private readonly globalParametersService: GlobalParametersService,
    private readonly walletService: WalletService,
    private readonly firebaseService: FirebaseService,
    private readonly emailService: EmailService,
    private readonly rideNotificationCleanupService: RideNotificationCleanupService,
  ) {}

  async cancelRide(rideId: string, userId: string, cancellationReason?: string): Promise<Ride> {
    const ride = await this.rideRepository.findOne({
      where: { id: rideId },
      relations: ['serviceType', 'vehicleType', 'transmissionType', 'userAccount', 'userAccount.userDetail', 'driverAccount', 'driverAccount.driver']
    });

    if (!ride) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND
      );
    }

    // Determine who is cancelling (user or driver)
    let userRole: UserRoles;
    if (ride.userAccountId === userId) {
      userRole = UserRoles.USER;
    } else if (ride.driverAccountId === userId) {
      userRole = UserRoles.DRIVER;
    } else {
      throw new CustomException(
        MESSAGE_CODES.RIDE_FORBIDDEN,
        MessageType.ERROR,
        HttpStatus.FORBIDDEN
      );
    }

    // Check if ride can be cancelled
    const cancellableStatuses = [
      RideStatus.SEARCHING,
      RideStatus.SCHEDULED,
      RideStatus.ACCEPTED,
      RideStatus.DRIVER_ARRIVING,
      RideStatus.DRIVER_ARRIVED
    ];

    if (!cancellableStatuses.includes(ride.status)) {
      throw new CustomException(
        MESSAGE_CODES.RIDE_CANNOT_CANCEL,
        MessageType.ERROR,
        HttpStatus.BAD_REQUEST
      );
    }

    const previousStatus = ride.status;
    const currentTime = await this.getCurrentTime();

    // Update ride status
    ride.status = RideStatus.CANCELLED;
    ride.cancellationReason = cancellationReason || `Cancelled by ${userRole.toLowerCase()}`;
    ride.cancelledAt = currentTime;
    ride.cancelledBy = userRole as string;

    // Handle refunds if ride was accepted and commission was deducted
    if (ride.driverAccountId && ride.commissionAmount && Number(ride.commissionAmount) > 0) {
      try {
        // Refund commission and tax to driver
        const refundAmount = Number(ride.commissionAmount || 0) + Number(ride.taxAmount || 0);
        if (refundAmount > 0) {
          await this.walletService.refund({
            accountId: ride.driverAccountId,
            amount: refundAmount,
            description: `Refund for cancelled ride ${ride.rideId} - Commission: ₹${ride.commissionAmount}, Tax: ₹${ride.taxAmount}`,
            referenceId: ride.id,
            refundReason: `Ride cancelled by ${userRole.toLowerCase()}`
          });
        }
      } catch (error) {
        console.error(`[RIDE CANCELLATION] Failed to refund driver for cancelled ride ${ride.rideId}:`, error.message);
      }
    }

    const savedRide = await this.rideRepository.save(ride);

    // INSTANT NOTIFICATION CLEANUP - Always destroy all ride-related notifications immediately
    const affectedUserIds = [ride.userAccountId];
    if (ride.driverAccountId) {
      affectedUserIds.push(ride.driverAccountId);
    }
    
    // Exclude drivers who need to receive dismissal messages from immediate cleanup
    const excludeDriverIds = [...(ride.notifiedDriverIds || [])];
    if (ride.driverAccountId) {
      excludeDriverIds.push(ride.driverAccountId);
    }
    
    // Clean up notifications but exclude drivers who need dismissal messages
    await this.rideNotificationCleanupService.cleanupRideNotifications(ride.rideId, affectedUserIds, excludeDriverIds);

    // Update driver status back to ONLINE if they were assigned
    if (ride.driverAccountId) {
      const driver = await this.driverRepository.findOne({
        where: { accountId: ride.driverAccountId }
      });

      if (driver && driver.activeStatus === DriverActiveStatus.BUSY) {
        driver.activeStatus = DriverActiveStatus.ONLINE;
        await this.driverRepository.save(driver);

        // Notify admin dashboard about driver status change
        this.liveDashboardService.notifyDriverStatusChange({
          driverId: driver.id,
          accountId: ride.driverAccountId,
          name: driver.name,
          activeStatus: DriverActiveStatus.ONLINE,
          previousStatus: DriverActiveStatus.BUSY,
          timestamp: currentTime
        });
      }
    }

    // Send WebSocket update to user
    this.rideGateway.notifyRideStatusToUser(ride.userAccountId, savedRide);

    // CRITICAL: Send WebSocket notification to driver to dismiss floating accept screen
    let driverNotificationResult = { success: false, message: 'No driver assigned' };
    if (ride.driverAccountId) {
      const notificationSent = this.rideGateway.notifyRideCancelledToDriver(ride.driverAccountId, {
        rideId: ride.rideId,
        rideUuid: ride.id,
        status: RideStatus.CANCELLED,
        cancelledBy: userRole,
        cancellationReason: ride.cancellationReason,
        shouldDismissFloatingScreen: true,
        timestamp: currentTime.toISOString()
      });
      
      driverNotificationResult = {
        success: notificationSent,
        message: notificationSent ? 'Driver notified successfully' : 'Driver not connected to WebSocket'
      };
    }

    // Also notify all drivers who might have received this ride request to dismiss their screens
    let multipleDriversResult = { notified: 0, total: 0 };
    if (ride.notifiedDriverIds && ride.notifiedDriverIds.length > 0) {
      multipleDriversResult = this.rideGateway.notifyMultipleDriversRideCancelled(ride.notifiedDriverIds, {
        rideId: ride.rideId,
        rideUuid: ride.id,
        status: RideStatus.CANCELLED,
        cancelledBy: userRole,
        cancellationReason: ride.cancellationReason,
        shouldDismissFloatingScreen: true,
        timestamp: currentTime.toISOString()
      });
    }

    // Log WebSocket notification results
    console.log(`[RIDE CANCELLATION] WebSocket notifications sent:`, {
      assignedDriver: driverNotificationResult,
      allNotifiedDrivers: multipleDriversResult,
      rideId: ride.rideId
    });

    // Send FCM notifications for ride cancellation
    await this.sendCancellationNotifications(ride, userRole, currentTime);

    // Notify admin dashboard about cancellation
    this.liveDashboardService.notifyRideCancellation({
      rideId: ride.rideId,
      userId: ride.userAccountId,
      driverId: ride.driverAccountId,
      serviceName: ride.serviceType?.name,
      estimatedFare: ride.estimatedFare,
      pickupLocation: ride.pickupLocation,
      dropoffLocation: ride.dropoffLocation,
      status: RideStatus.CANCELLED,
      cancellationReason: ride.cancellationReason,
      cancelledBy: userRole,
      timestamp: currentTime
    });

    // Track status change for live dashboard
    this.liveDashboardService.notifyRideStatusChange({
      rideId: ride.rideId,
      userId: ride.userAccountId,
      driverId: ride.driverAccountId,
      previousStatus: previousStatus,
      newStatus: RideStatus.CANCELLED,
      serviceName: ride.serviceType?.name,
      estimatedFare: ride.estimatedFare,
      pickupLocation: ride.pickupLocation,
      dropoffLocation: ride.dropoffLocation,
      timestamp: currentTime,
      statusChangeReason: `${userRole} cancelled: ${ride.cancellationReason}`
    });

    return savedRide;
  }

  private async getCurrentTime(): Promise<Date> {
    const globalParams = await this.globalParametersService.getGlobalParameters();
    const timezone = globalParams.defaultTimezone;
    return toZonedTime(new Date(), timezone);
  }

  private async sendCancellationNotifications(ride: Ride, cancelledBy: UserRoles, currentTime: Date): Promise<void> {
    try {
      if (cancelledBy === UserRoles.USER) {
        // User cancelled - notify driver about ride cancellation
        if (ride.driverAccountId) {
          const driverAccount = await this.accountRepository.findOne({ 
            where: { id: ride.driverAccountId }, 
            select: ['fcmToken'] 
          });

          if (driverAccount?.fcmToken && this.firebaseService.isFirebaseEnabled()) {
            this.firebaseService.sendNotification(
              [driverAccount.fcmToken],
              'Ride Cancelled by User',
              `Ride ${ride.rideId} has been cancelled by the user. You are now available for new rides.`,
              { type: 'ride_cancelled_by_user', rideId: ride.rideId }
            ).catch(error => {
              console.error(`[RIDE CANCELLATION] FCM failed for driver:`, error.message);
            });
          } else {
            console.log(`[RIDE CANCELLATION] FCM not sent to driver - Token: ${driverAccount?.fcmToken ? 'Present' : 'Missing'}, Firebase: ${this.firebaseService.isFirebaseEnabled() ? 'Enabled' : 'Disabled'}`);
          }
        }
      } else if (cancelledBy === UserRoles.DRIVER) {
        // Driver cancelled - notify user about ride cancellation (FCM + DB only, no email)
        const userAccount = await this.accountRepository.findOne({ 
          where: { id: ride.userAccountId }, 
          select: ['fcmToken'] 
        });

        // Send FCM to user
        if (userAccount?.fcmToken && this.firebaseService.isFirebaseEnabled()) {
          this.firebaseService.sendNotification(
            [userAccount.fcmToken],
            '🚔 Ride Cancelled by Driver',
            `Your ride ${ride.rideId} has been cancelled by the driver. We apologize for the inconvenience.`,
            { type: 'ride_cancelled_by_driver', rideId: ride.rideId }
          ).catch(error => {
            console.error(`[RIDE CANCELLATION] FCM failed for user:`, error.message);
          });
        } else {
          console.log(`[RIDE CANCELLATION] FCM not sent to user - Token: ${userAccount?.fcmToken ? 'Present' : 'Missing'}, Firebase: ${this.firebaseService.isFirebaseEnabled() ? 'Enabled' : 'Disabled'}`);
        }

        // Send DB notification to user
        try {
          await this.notificationsService.create({
            title: 'Ride Cancelled by Driver',
            message: `Your ride ${ride.rideId} has been cancelled by the driver. We apologize for the inconvenience.`,
            type: NotificationType.IN_APP,
            category: NotificationCategory.RIDE_CANCELLED,
            priority: NotificationPriority.HIGH,
            userIds: [ride.userAccountId],
            createdBy: ride.driverAccountId || ride.userAccountId // Use valid UUID instead of 'SYSTEM'
          });
        } catch (error) {
          console.error(`[RIDE CANCELLATION] DB notification failed for user:`, error.message);
        }
      }
      
    } catch (error) {
      console.error(`[RIDE CANCELLATION] Error sending cancellation notifications:`, error.message);
    }
  }
}