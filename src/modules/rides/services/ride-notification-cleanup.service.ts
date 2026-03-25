/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable, Logger } from '@nestjs/common';
import { NotificationGateway } from '../../websocket/notification.gateway';
import { RideGateway } from '../../websocket/ride.gateway';

@Injectable()
export class RideNotificationCleanupService {
  private readonly logger = new Logger(RideNotificationCleanupService.name);

  constructor(
    private readonly notificationGateway: NotificationGateway,
    private readonly rideGateway: RideGateway,
  ) {}

  /**
   * Instantly cleanup all ride-related notifications when a ride is cancelled
   */
  async cleanupRideNotifications(rideId: string, userIds: string[], excludeDriverIds: string[] = []): Promise<void> {
    try {
      this.logger.log(`Starting notification cleanup for ride ${rideId}`);

      // Send WebSocket notification to destroy/hide notifications in real-time
      await this.sendNotificationDestroySignal(rideId, userIds);

      // 3. Clean up any pending driver notifications for this ride (with delay and exclusions)
      await this.cleanupDriverNotifications(rideId, excludeDriverIds);

      this.logger.log(`Notification cleanup completed for ride ${rideId}`);
    } catch (error) {
      this.logger.error(`Failed to cleanup notifications for ride ${rideId}:`, error.message);
    }
  }

  /**
   * Send WebSocket signal to destroy/hide notifications in real-time
   */
  private async sendNotificationDestroySignal(rideId: string, userIds: string[]): Promise<void> {
    const destroySignal = {
      type: 'NOTIFICATION_DESTROY',
      rideId,
      action: 'HIDE_RIDE_NOTIFICATIONS',
      timestamp: new Date().toISOString()
    };

    // Send to all affected users
    for (const userId of userIds) {
      try {
        // Send via notification gateway
        this.notificationGateway.sendNotificationToUser(userId, {
          id: `destroy-${rideId}`,
          title: 'Notifications Cleared',
          message: `All notifications for ride ${rideId} have been cleared`,
          type: 'SYSTEM',
          category: 'SYSTEM',
          priority: 'LOW',
          customData: destroySignal,
          createdAt: new Date()
        });

        // Also send via ride gateway for immediate UI updates
        this.rideGateway.sendNotificationToUser(userId, {
          type: 'SYSTEM',
          category: 'SYSTEM',
          priority: 'LOW',
          customData: destroySignal,
          timestamp: new Date().toISOString()
        });
      } catch (error) {
        this.logger.warn(`Failed to send destroy signal to user ${userId}:`, error.message);
      }
    }

    this.logger.log(`Sent notification destroy signals for ride ${rideId} to ${userIds.length} users`);
  }

  /**
   * Clean up any pending driver notifications for the cancelled ride
   * BUT ONLY after WebSocket dismissal messages have been sent
   */
  private async cleanupDriverNotifications(rideId: string, excludeDriverIds: string[] = []): Promise<void> {
    // Add a small delay to ensure WebSocket dismissal messages are sent first
    setTimeout(() => {
      const driverCleanupSignal = {
        type: 'DRIVER_NOTIFICATION_CLEANUP',
        rideId,
        action: 'REMOVE_RIDE_REQUEST',
        timestamp: new Date().toISOString()
      };

      // Broadcast to all connected drivers EXCEPT those who need to receive dismissal messages
      const driverIds = Array.from(this.rideGateway['connectedDrivers'].keys())
        .filter(driverId => !excludeDriverIds.includes(driverId));
        
      driverIds.forEach(driverId => {
        this.rideGateway.sendNotificationToDriver(driverId, {
          type: 'SYSTEM',
          category: 'SYSTEM', 
          priority: 'LOW',
          customData: driverCleanupSignal,
          timestamp: new Date().toISOString()
        });
      });

      this.logger.log(`Sent driver notification cleanup signal for ride ${rideId} to ${driverIds.length} drivers (excluded ${excludeDriverIds.length} drivers)`);
    }, 2000); // 2 second delay to ensure dismissal messages are sent first
  }

  /**
   * Cleanup notifications for a specific user and ride
   */
  async cleanupUserRideNotifications(userId: string, rideId: string): Promise<void> {
    try {
      // Send individual cleanup signal
      const cleanupSignal = {
        type: 'USER_RIDE_NOTIFICATIONS_CLEARED',
        rideId,
        userId,
        timestamp: new Date().toISOString()
      };

      this.rideGateway.sendNotificationToUser(userId, {
        type: 'SYSTEM',
        category: 'SYSTEM',
        priority: 'LOW', 
        customData: cleanupSignal,
        timestamp: new Date().toISOString()
      });

      this.logger.log(`Cleaned up notifications for user ${userId} and ride ${rideId}`);
    } catch (error) {
      this.logger.error(`Failed to cleanup user notifications:`, error.message);
    }
  }


}