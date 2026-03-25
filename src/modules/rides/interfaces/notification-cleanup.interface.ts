/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

export interface NotificationDestroyEvent {
  type: 'NOTIFICATION_DESTROY';
  rideId: string;
  action: 'HIDE_RIDE_NOTIFICATIONS';
  timestamp: string;
}

export interface DriverNotificationCleanupEvent {
  type: 'DRIVER_NOTIFICATION_CLEANUP';
  rideId: string;
  action: 'REMOVE_RIDE_REQUEST';
  timestamp: string;
}

export interface UserRideNotificationsClearedEvent {
  type: 'USER_RIDE_NOTIFICATIONS_CLEARED';
  rideId: string;
  userId: string;
  timestamp: string;
}

export interface RideNotificationCleanupResponse {
  success: boolean;
  rideId: string;
  cleanedNotifications: number;
  message: string;
}

/**
 * WebSocket Events for Ride Notification Cleanup
 * 
 * Frontend should listen for these events:
 * 
 * 1. 'ride_notifications_destroyed' - Hide all notifications for a specific ride
 * 2. 'ride_request_cancelled' - Remove ride request from driver's notification queue
 * 3. 'user_ride_notifications_cleared' - Clear specific user's ride notifications
 * 
 * Event Payload Examples:
 * 
 * ride_notifications_destroyed:
 * {
 *   type: 'NOTIFICATION_DESTROY',
 *   rideId: 'RID20250115XXXXX',
 *   action: 'HIDE_RIDE_NOTIFICATIONS',
 *   timestamp: '2025-01-15T10:30:00.000Z'
 * }
 * 
 * ride_request_cancelled:
 * {
 *   type: 'DRIVER_NOTIFICATION_CLEANUP',
 *   rideId: 'RID20250115XXXXX',
 *   action: 'REMOVE_RIDE_REQUEST',
 *   timestamp: '2025-01-15T10:30:00.000Z'
 * }
 * 
 * Frontend Implementation Example:
 * 
 * socket.on('ride_notifications_destroyed', (data) => {
 *   // Hide all notifications related to this ride
 *   hideNotificationsByRideId(data.rideId);
 *   // Close any open notification modals/popups
 *   closeRideNotificationModals(data.rideId);
 *   // Update notification badge count
 *   updateNotificationBadge();
 * });
 * 
 * socket.on('ride_request_cancelled', (data) => {
 *   // Remove ride request from driver's active requests
 *   removeRideRequestFromQueue(data.rideId);
 *   // Hide ride request notification
 *   hideRideRequestNotification(data.rideId);
 * });
 */