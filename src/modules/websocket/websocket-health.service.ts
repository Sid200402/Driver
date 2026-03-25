/**
 * WebSocket Health Check Service
 * Use this to monitor WebSocket functionality
 */

import { Injectable, Logger } from '@nestjs/common';
import { NotificationGateway } from '../websocket/notification.gateway';
import { RideGateway } from '../websocket/ride.gateway';

@Injectable()
export class WebSocketHealthService {
  private readonly logger = new Logger(WebSocketHealthService.name);

  constructor(
    private readonly notificationGateway: NotificationGateway,
    private readonly rideGateway: RideGateway,
  ) {}

  // Test notification delivery
  async testNotificationDelivery(userId: string): Promise<boolean> {
    try {
      const testNotification = {
        id: 'test-' + Date.now(),
        title: 'WebSocket Test',
        message: 'Testing notification delivery',
        type: 'TEST',
        timestamp: new Date().toISOString(),
      };

      this.notificationGateway.sendNotificationToUser(userId, testNotification);
      this.logger.log(`Notification test for user ${userId}: SUCCESS`);
      return true;
    } catch (error) {
      this.logger.error(`Notification test failed for user ${userId}: ${error.message}`);
      return false;
    }
  }

  // Test ride status update
  async testRideStatusUpdate(userId: string): Promise<boolean> {
    try {
      const testRideData = {
        id: 'test-ride-' + Date.now(),
        rideId: 'TEST123',
        status: 'TESTING',
        timestamp: new Date().toISOString(),
      };

      this.rideGateway.notifyRideStatusToUser(userId, testRideData);
      this.logger.log(`Ride status test for user ${userId}: SUCCESS`);
      return true;
    } catch (error) {
      this.logger.error(`Ride status test failed for user ${userId}: ${error.message}`);
      return false;
    }
  }

  // Get connection statistics
  getConnectionStats() {
    const notificationConnections = this.notificationGateway['connectedUsers']?.size || 0;
    const rideConnections = this.rideGateway['connectedUsers']?.size || 0;
    const driverConnections = this.rideGateway['connectedDrivers']?.size || 0;

    const stats = {
      notificationConnections,
      rideConnections,
      driverConnections,
      timestamp: new Date().toISOString(),
    };

    this.logger.log(`WebSocket Stats: ${JSON.stringify(stats)}`);
    return stats;
  }
}