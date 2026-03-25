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
import { Account } from '../../account/entities/account.entity';
import { NotificationsService } from '../../notifications/notifications.service';
import { RideGateway } from '../../websocket/ride.gateway';
import { LiveDashboardService } from '../../live-dashboard/live-dashboard.service';
import { GlobalParametersService } from '../../global-parameters/global-parameters.service';
import { FirebaseService } from '../../../core/services/firebase.service';
import { CustomException } from '../../../shared/exceptions/custom.exception';
import { MESSAGE_CODES } from '../../../shared/constants/message-codes';
import { MessageType } from '../../../shared/enums/message-type.enum';
import { RideStatus } from '../../../shared/enums/ride-status.enum';
import { NotificationType, NotificationCategory, NotificationPriority } from '../../../shared/enums/notification.enum';

@Injectable()
export class RideArrivalService {
  constructor(
    @InjectRepository(Ride)
    private readonly rideRepository: Repository<Ride>,
    @InjectRepository(Account)
    private readonly accountRepository: Repository<Account>,
    private readonly notificationsService: NotificationsService,
    private readonly rideGateway: RideGateway,
    private readonly liveDashboardService: LiveDashboardService,
    private readonly globalParametersService: GlobalParametersService,
    private readonly firebaseService: FirebaseService,
  ) {}

  async markDriverArrived(rideId: string, driverId: string): Promise<Ride> {
    const ride = await this.rideRepository.findOne({ where: { id: rideId } });

    if (!ride) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND
      );
    }

    if (ride.driverAccountId !== driverId) {
      throw new CustomException(
        MESSAGE_CODES.RIDE_NOT_ASSIGNED,
        MessageType.ERROR,
        HttpStatus.FORBIDDEN
      );
    }

    if (ride.status !== RideStatus.ACCEPTED && ride.status !== RideStatus.DRIVER_ARRIVING) {
      throw new CustomException(
        MESSAGE_CODES.RIDE_CANNOT_MARK_ARRIVED,
        MessageType.ERROR,
        HttpStatus.BAD_REQUEST
      );
    }

    ride.status = RideStatus.DRIVER_ARRIVED;
    const savedRide = await this.rideRepository.save(ride);

    // Fetch complete ride data with relations for websocket
    const completeRide = await this.rideRepository.findOne({
      where: { id: savedRide.id },
      relations: ['serviceType', 'vehicleType', 'transmissionType', 'userAccount', 'userAccount.userDetail', 'driverAccount', 'driverAccount.driver']
    });

    // Send websocket notification to user
    if (completeRide) {
      this.rideGateway.notifyRideStatusToUser(ride.userAccountId, completeRide);
      
      // Notify admin dashboard
      this.liveDashboardService.notifyRideBooking({
        rideId: completeRide.rideId,
        userId: completeRide.userAccountId,
        driverId: completeRide.driverAccountId,
        serviceName: completeRide.serviceType?.name,
        estimatedFare: completeRide.estimatedFare,
        pickupLocation: completeRide.pickupLocation,
        dropoffLocation: completeRide.dropoffLocation,
        status: completeRide.status,
        timestamp: await this.getCurrentTime()
      });
      
      // Track status change for live dashboard
      this.liveDashboardService.notifyRideStatusChange({
        rideId: completeRide.rideId,
        userId: completeRide.userAccountId,
        driverId: completeRide.driverAccountId,
        previousStatus: ride.status,
        newStatus: RideStatus.DRIVER_ARRIVED,
        serviceName: completeRide.serviceType?.name,
        estimatedFare: completeRide.estimatedFare,
        pickupLocation: completeRide.pickupLocation,
        dropoffLocation: completeRide.dropoffLocation,
        timestamp: await this.getCurrentTime(),
        statusChangeReason: 'Driver arrived at pickup location'
      });
    }

    // Remove OTP from response for driver
    (savedRide as any).rideOtp = undefined;

    // Send FCM and WebSocket to user with OTP when driver arrives
    const userAccount = await this.accountRepository.findOne({ 
      where: { id: ride.userAccountId }, 
      select: ['fcmToken'] 
    });

    // FCM notification to user with OTP (no DB storage)
    if (userAccount?.fcmToken) {
      this.firebaseService.sendNotification(
        [userAccount.fcmToken],
        '🚗 Driver Arrived at Pickup',
        `Your driver has arrived! Please share your OTP: ${completeRide?.rideOtp || 'N/A'} to start the ride.`,
        { type: 'driver_arrived', rideId: savedRide.rideId, otp: completeRide?.rideOtp || '' }
      ).catch(() => {});
    }

    return savedRide;
  }

  private async getCurrentTime(): Promise<Date> {
    const globalParams = await this.globalParametersService.getGlobalParameters();
    const timezone = globalParams.defaultTimezone;
    return toZonedTime(new Date(), timezone);
  }
}
