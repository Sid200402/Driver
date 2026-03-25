/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThanOrEqual } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Ride } from '../entities/ride.entity';
import { RideStatus } from '../../../shared/enums/ride-status.enum';
import { RideBookingService } from './ride-booking.service';

@Injectable()
export class RideSchedulerService {
  private readonly logger = new Logger(RideSchedulerService.name);

  constructor(
    @InjectRepository(Ride)
    private readonly rideRepository: Repository<Ride>,
    private readonly rideBookingService: RideBookingService,
  ) {}

  // Run every minute to check for scheduled rides
  @Cron(CronExpression.EVERY_MINUTE)
  async checkScheduledRides(): Promise<void> {
    const now = new Date();
    const thirtyMinutesFromNow = new Date(now.getTime() + 30 * 60 * 1000);

    try {
      // Find scheduled rides that should start searching (30 minutes before scheduled time)
      const ridesToStart = await this.rideRepository.find({
        where: {
          status: RideStatus.SCHEDULED,
          scheduledAt: LessThanOrEqual(thirtyMinutesFromNow)
        },
        select: ['id', 'rideId', 'scheduledAt', 'userAccountId']
      });

      if (ridesToStart.length > 0) {
        this.logger.log(`Found ${ridesToStart.length} scheduled rides to start searching`);
        
        for (const ride of ridesToStart) {
          this.logger.log(`Starting search for scheduled ride ${ride.rideId} (scheduled at ${ride.scheduledAt})`);
          
          try {
            await this.rideBookingService.startScheduledRideSearch(ride.rideId);
          } catch (error) {
            this.logger.error(`Failed to start search for scheduled ride ${ride.rideId}:`, error);
          }
        }
      }
    } catch (error) {
      this.logger.error('Error checking scheduled rides:', error);
    }
  }

  // Run every 5 minutes to clean up old searching rides that might be stuck
  @Cron('*/5 * * * *')
  async cleanupStuckRides(): Promise<void> {
    const now = new Date();
    const fifteenMinutesAgo = new Date(now.getTime() - 15 * 60 * 1000);

    try {
      // Find rides that have been searching for more than 15 minutes
      const stuckRides = await this.rideRepository.find({
        where: {
          status: RideStatus.SEARCHING,
          updatedAt: LessThanOrEqual(fifteenMinutesAgo)
        },
        select: ['id', 'rideId', 'searchRetryCount', 'maxRetries', 'userAccountId']
      });

      if (stuckRides.length > 0) {
        this.logger.warn(`Found ${stuckRides.length} potentially stuck rides`);
        
        for (const ride of stuckRides) {
          const currentRetry = ride.searchRetryCount || 0;
          const maxRetries = ride.maxRetries || 3;
          
          if (currentRetry >= maxRetries) {
            this.logger.log(`Cancelling stuck ride ${ride.rideId} (max retries reached)`);
            await this.rideRepository.update(ride.id, {
              status: RideStatus.CANCELLED,
              cancellationReason: 'No driver found - search timeout',
              cancelledAt: now
            });
          } else {
            this.logger.log(`Retrying stuck ride ${ride.rideId} (retry ${currentRetry + 1}/${maxRetries})`);
            // Start a new search for this ride
            const fullRide = await this.rideRepository.findOne({ where: { id: ride.id } });
            if (fullRide) {
              await this.rideBookingService.startScheduledRideSearch(fullRide.rideId);
            }
          }
        }
      }
    } catch (error) {
      this.logger.error('Error cleaning up stuck rides:', error);
    }
  }
}