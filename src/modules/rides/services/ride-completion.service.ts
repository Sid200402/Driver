/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable, HttpStatus, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { toZonedTime } from 'date-fns-tz';
import { Ride } from '../entities/ride.entity';
import { Driver } from '../../drivers/entities/driver.entity';
import { UserDetail } from '../../user-details/entities/user-detail.entity';
import { Account } from '../../account/entities/account.entity';
import { IRideCompletionService } from '../interfaces/ride-completion.interface';
import { NotificationsService } from '../../notifications/notifications.service';
import { LiveDashboardService } from '../../live-dashboard/live-dashboard.service';
import { RideGateway } from '../../websocket/ride.gateway';
import { GlobalParametersService } from '../../global-parameters/global-parameters.service';
import { FirebaseService } from '../../../core/services/firebase.service';
import { EmailService } from '../../email/email.service';
import { ISettingsService } from '../../settings/interfaces/settings-service.interface';
import { CustomException } from '../../../shared/exceptions/custom.exception';
import { MESSAGE_CODES } from '../../../shared/constants/message-codes';
import { MessageType } from '../../../shared/enums/message-type.enum';
import { RideStatus } from '../../../shared/enums/ride-status.enum';
import { DriverActiveStatus } from '../../../shared/enums/driver-active-status.enum';
import { NotificationType, NotificationCategory, NotificationPriority } from '../../../shared/enums/notification.enum';
import { EmailTemplateType } from '../../../shared/enums/email.enum';
import { AmountUtil } from '../../../shared/utils/amount.util';

@Injectable()
export class RideCompletionService implements IRideCompletionService {
  constructor(
    @InjectRepository(Ride)
    private readonly rideRepository: Repository<Ride>,
    @InjectRepository(Driver)
    private readonly driverRepository: Repository<Driver>,
    @InjectRepository(UserDetail)
    private readonly userDetailRepository: Repository<UserDetail>,
    @InjectRepository(Account)
    private readonly accountRepository: Repository<Account>,
    private readonly notificationsService: NotificationsService,
    private readonly liveDashboardService: LiveDashboardService,
    private readonly rideGateway: RideGateway,
    private readonly globalParametersService: GlobalParametersService,
    private readonly firebaseService: FirebaseService,
    private readonly emailService: EmailService,
    @Inject('ISettingsService')
    private readonly settingsService: ISettingsService,
  ) {}

  async completeRide(rideId: string, driverId: string, checks: { keyChecked: boolean; parseChecked: boolean; parkedChecked: boolean; phoneChecked: boolean; etcChecked: boolean}): Promise<Ride> {
    const ride = await this.rideRepository.findOne({ where: { id: rideId } });

    if (!ride) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    if (ride.status !== RideStatus.IN_PROGRESS) {
      throw new CustomException(
        MESSAGE_CODES.RIDE_NOT_IN_PROGRESS,
        MessageType.ERROR,
        HttpStatus.BAD_REQUEST
      );
    }

    if (ride.driverAccountId !== driverId) {
      throw new CustomException(
        MESSAGE_CODES.RIDE_NOT_ASSIGNED,
        MessageType.ERROR,
        HttpStatus.FORBIDDEN
      );
    }

    if (!checks.keyChecked || !checks.parseChecked || !checks.parkedChecked || !checks.phoneChecked || !checks.etcChecked) {
      throw new CustomException(
        MESSAGE_CODES.RIDE_CHECKS_INCOMPLETE,
        MessageType.ERROR,
        HttpStatus.BAD_REQUEST
      );
    }

    ride.status = RideStatus.COMPLETED;
    ride.completedAt = await this.getCurrentTime();
    ride.actualFare = ride.estimatedFare;
    ride.driverEarnings = ride.estimatedFare - (ride.commissionAmount || 0);
    ride.keyChecked = checks.keyChecked;
    ride.parseChecked = checks.parseChecked;
    ride.parkedChecked = checks.parkedChecked;
    ride.phoneChecked = checks.phoneChecked;
    ride.etcChecked = checks.etcChecked;


    const savedRide = await this.rideRepository.save(ride);

    // Fetch complete ride data with relations for websocket
    const completeRide = await this.rideRepository.findOne({
      where: { id: savedRide.id },
      relations: ['serviceType', 'vehicleType', 'transmissionType', 'userAccount', 'userAccount.userDetail', 'driverAccount', 'driverAccount.driver']
    });

    // Send websocket notification to user
    if (completeRide) {
      try {
        this.rideGateway.notifyRideStatusToUser(ride.userAccountId, completeRide);
      } catch (error) {
        // Silent error handling
      }
      
      // Notify admin dashboard
      try {
        this.liveDashboardService.notifyRideBooking({
          rideId: completeRide.rideId,
          userId: completeRide.userAccountId,
          driverId: completeRide.driverAccountId,
          serviceName: completeRide.serviceType?.name,
          estimatedFare: completeRide.estimatedFare,
          actualFare: completeRide.actualFare,
          pickupLocation: completeRide.pickupLocation,
          dropoffLocation: completeRide.dropoffLocation,
          status: completeRide.status,
          timestamp: await this.getCurrentTime()
        });
      } catch (error) {
        // Silent error handling
      }
      
      // Track status change for live dashboard
      try {
        this.liveDashboardService.notifyRideStatusChange({
          rideId: completeRide.rideId,
          userId: completeRide.userAccountId,
          driverId: completeRide.driverAccountId,
          previousStatus: RideStatus.IN_PROGRESS,
          newStatus: RideStatus.COMPLETED,
          serviceName: completeRide.serviceType?.name,
          estimatedFare: completeRide.estimatedFare,
          actualFare: completeRide.actualFare,
          pickupLocation: completeRide.pickupLocation,
          dropoffLocation: completeRide.dropoffLocation,
          timestamp: await this.getCurrentTime(),
          statusChangeReason: 'Ride completed successfully'
        });
      } catch (error) {
        // Silent error handling
      }
    }

    const driver = await this.driverRepository.findOne({
      where: { accountId: driverId },
    });

    if (driver) {
      try {
        const previousStatus = driver.activeStatus;
        driver.activeStatus = DriverActiveStatus.ONLINE;
        driver.totalRides = (driver.totalRides || 0) + 1;
        driver.totalIncome = Number(driver.totalIncome || 0) + Number(ride.driverEarnings || 0);
        
        // Update total hours and distance
        const rideHours = Number(ride.hours || 0) + (Number(ride.days || 0) * 12);
        driver.totalHours = Number(driver.totalHours || 0) + rideHours;
        driver.totalDistance = Number(driver.totalDistance || 0) + Number(ride.distance || 0);
        
        await this.driverRepository.save(driver);

        // Notify admin dashboard about driver status change
        this.liveDashboardService.notifyDriverStatusChange({
          driverId: driver.id,
          accountId: driverId,
          name: driver.name,
          activeStatus: DriverActiveStatus.ONLINE,
          previousStatus: previousStatus,
          timestamp: await this.getCurrentTime()
        });
      } catch (error) {
        // Silent error handling
      }
    }

    const userDetail = await this.userDetailRepository.findOne({
      where: { accountId: savedRide.userAccountId },
    });

    if (userDetail) {
      try {
        userDetail.totalRides = (userDetail.totalRides || 0) + 1;
        userDetail.totalExpense = Number(userDetail.totalExpense || 0) + Number(ride.actualFare || 0);
        await this.userDetailRepository.save(userDetail);
      } catch (error) {
        // Silent error handling
      }
    }

    // Send notifications: FCM (no DB), Email (no DB), Database record (with DB)
    const [userAccount, driverAccount, settings] = await Promise.all([
      this.accountRepository.findOne({ where: { id: savedRide.userAccountId }, select: ['fcmToken', 'email'] }),
      this.accountRepository.findOne({ where: { id: driverId }, select: ['fcmToken', 'email'] }),
      this.settingsService.getSystemSettings() // Fetch settings for logo
    ]);
    
    const companyLogoUrl = settings?.logoLight ?? undefined; // Get logo URL from settings

    // FCM notifications (no DB storage)
    if (userAccount?.fcmToken) {
      try {
        await this.firebaseService.sendNotification(
          [userAccount.fcmToken],
          '🎉 Ride Completed',
          `Your ride has been completed successfully! Total fare: ${AmountUtil.formatForFCM(savedRide.actualFare)}. Thank you for riding with us!`,
          { type: 'ride_completed', rideId: savedRide.rideId, fare: savedRide.actualFare.toString() },
          companyLogoUrl // Company logo from settings
        );
      } catch (error) {
        // Silent error handling
      }
    }

    if (driverAccount?.fcmToken) {
      try {
        await this.firebaseService.sendNotification(
          [driverAccount.fcmToken],
          '💰 Ride Completed - Earnings Received',
          `Congratulations! Ride ${savedRide.rideId} completed. Your earnings: ${AmountUtil.formatForFCM(savedRide.driverEarnings)}. You're now available for new rides!`,
          { type: 'ride_completed_driver', rideId: savedRide.rideId, earnings: savedRide.driverEarnings.toString() },
          companyLogoUrl // Company logo from settings
        );
      } catch (error) {
        // Silent error handling
      }
    }

    // Email invoices to both user and driver (no DB storage)
    if (userAccount?.email) {
      try {
        await this.emailService.sendTemplateEmail(
          EmailTemplateType.RIDE_INVOICE_USER,
          userAccount.email,
          {
            rideId: savedRide.rideId,
            totalFare: AmountUtil.formatForEmail(savedRide.actualFare),
            pickupLocation: savedRide.pickupLocation || 'N/A',
            dropoffLocation: savedRide.dropoffLocation || 'N/A',
            completedAt: savedRide.completedAt.toLocaleDateString('en-IN'),
            distance: AmountUtil.round(savedRide.distance),
            duration: savedRide.duration?.toString() || '0'
          }
        );
      } catch (error) {
        // Silent error handling
      }
    }

    if (driverAccount?.email) {
      try {
        await this.emailService.sendTemplateEmail(
          EmailTemplateType.RIDE_INVOICE_DRIVER,
          driverAccount.email,
          {
            rideId: savedRide.rideId,
            totalFare: AmountUtil.formatForEmail(savedRide.actualFare),
            earnings: AmountUtil.formatForEmail(savedRide.driverEarnings),
            commission: AmountUtil.formatForEmail(savedRide.commissionAmount || 0),
            tax: AmountUtil.formatForEmail(savedRide.taxAmount || 0),
            pickupLocation: savedRide.pickupLocation || 'N/A',
            dropoffLocation: savedRide.dropoffLocation || 'N/A',
            completedAt: savedRide.completedAt.toLocaleDateString('en-IN'),
            distance: AmountUtil.round(savedRide.distance),
            duration: savedRide.duration?.toString() || '0'
          }
        );
      } catch (error) {
        // Silent error handling
      }
    }

    // Database notifications (important records)
    try {
      await this.notificationsService.create({
        title: 'Ride Completed',
        message: `Your ride ${savedRide.rideId} has been completed. Total fare: ${AmountUtil.formatForDB(savedRide.actualFare)}`,
        type: NotificationType.IN_APP,
        category: NotificationCategory.RIDE_COMPLETED,
        priority: NotificationPriority.HIGH,
        userIds: [savedRide.userAccountId],
        createdBy: driverId
      });
    } catch (error) {
      // Silent error handling
    }

    try {
      await this.notificationsService.create({
        title: 'Ride Completed',
        message: `Ride ${savedRide.rideId} completed. You earned: ${AmountUtil.formatForDB(savedRide.driverEarnings)}`,
        type: NotificationType.IN_APP,
        category: NotificationCategory.RIDE_COMPLETED,
        priority: NotificationPriority.HIGH,
        userIds: [driverId],
        createdBy: driverId
      });
    } catch (error) {
      // Silent error handling
    }

    // Notify live dashboard
    try {
      this.liveDashboardService.notifyRideBooking({
        rideId: savedRide.rideId,
        userId: savedRide.userAccountId,
        driverId,
        estimatedFare: savedRide.estimatedFare,
        actualFare: savedRide.actualFare,
        commissionAmount: savedRide.commissionAmount || 0,
        status: 'COMPLETED',
        completedAt: savedRide.completedAt,
        timestamp: await this.getCurrentTime()
      });
    } catch (error) {
      // Silent error handling
    }
    
    return savedRide;
  }

  private async getCurrentTime(): Promise<Date> {
    const globalParams = await this.globalParametersService.getGlobalParameters();
    const timezone = globalParams.defaultTimezone;
    return toZonedTime(new Date(), timezone);
  }
}
