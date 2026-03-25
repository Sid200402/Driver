/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Ride } from '../entities/ride.entity';
import { RideBookingService } from './ride-booking.service';
import { DriverMatchingService } from './driver-matching.service';
import { RideStatus } from '../../../shared/enums/ride-status.enum';

@Injectable()
export class RideSchedulerService {
  private readonly logger = new Logger(RideSchedulerService.name);

  constructor(
    @InjectRepository(Ride)
    private readonly rideRepository: Repository<Ride>,
    private readonly rideBookingService: RideBookingService,
    private readonly driverMatchingService: DriverMatchingService,
  ) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async handleScheduledRides(): Promise<void> {
    const now = new Date();
    const thirtyMinutesLater = new Date(now.getTime() + 30 * 60 * 1000);

    const scheduledRides = await this.rideRepository.find({
      where: { status: RideStatus.SCHEDULED },
    });

    for (const ride of scheduledRides) {
      if (ride.scheduledAt <= thirtyMinutesLater) {
        this.logger.log(`Starting driver search for scheduled ride ${ride.rideId}`);
        
        // Use the new continuous search system
        await this.rideBookingService.startScheduledRideSearch(ride.rideId);
      }
    }
  }

  @Cron('0 0 2 * * *')
  async cleanupOldRides(): Promise<void> {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    // Cleanup old cancelled/timeout/completed rides
    const result = await this.rideRepository.delete({
      status: RideStatus.TIMEOUT,
      createdAt: LessThan(thirtyDaysAgo),
    });

    this.logger.log(`Cleaned up ${result.affected} old rides`);
  }

  // Track expired notifications every minute for analytics
  @Cron(CronExpression.EVERY_MINUTE)
  async trackExpiredNotifications(): Promise<void> {
    try {
      await this.driverMatchingService.trackExpiredNotifications();
    } catch (error) {
      this.logger.error('Failed to track expired notifications:', error);
    }
  }
}
