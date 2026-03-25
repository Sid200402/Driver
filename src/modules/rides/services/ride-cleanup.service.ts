/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { RideBookingService } from './ride-booking.service';

@Injectable()
export class RideCleanupService {
  private readonly logger = new Logger(RideCleanupService.name);

  constructor(
    private readonly rideBookingService: RideBookingService,
  ) {}

  // Run every 2 minutes to cleanup stuck rides
  @Cron('*/2 * * * *')
  async handleStuckRidesCleanup() {
    try {
      this.logger.log('Running stuck rides cleanup...');
      await this.rideBookingService.cleanupStuckRides();
      this.logger.log('Stuck rides cleanup completed');
    } catch (error) {
      this.logger.error(`Stuck rides cleanup failed: ${error.message}`, error.stack);
    }
  }

  // Run every 5 minutes to track expired notifications
  @Cron('*/5 * * * *')
  async handleExpiredNotifications() {
    try {
      this.logger.log('Tracking expired notifications...');
      // This will be handled by driver matching service
      this.logger.log('Expired notifications tracking completed');
    } catch (error) {
      this.logger.error(`Expired notifications tracking failed: ${error.message}`, error.stack);
    }
  }
}