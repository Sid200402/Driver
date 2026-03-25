import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket, Namespace } from 'socket.io';
import { Logger } from '@nestjs/common';
import { LiveTrackingGateway } from '../live-tracking/live-tracking.gateway';

@WebSocketGateway({
  cors: {
    origin: '*',
    credentials: true,
  },
  namespace: '/rides',
})
export class RideGateway
  implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Namespace;

  private readonly logger = new Logger(RideGateway.name);
  private connectedUsers = new Map<string, { socketId: string; lastHeartbeat: number }>();
  private connectedDrivers = new Map<string, { socketId: string; lastHeartbeat: number }>();

  constructor(
    private readonly liveTrackingGateway: LiveTrackingGateway,
  ) {
    // No cleanup needed - let connections persist
  }

  handleConnection(client: Socket) {
    this.logger.log(`🔌 Client connected: ${client.id} from ${client.handshake.address}`);
    
    // Extract driverId from handshake.auth (as per mobile app implementation)
    const { driverId, token } = client.handshake.auth || {};
    
    if (driverId) {
      // Auto-register driver from handshake.auth
      this.connectedDrivers.set(driverId, {
        socketId: client.id,
        lastHeartbeat: Date.now()
      });
      
      this.logger.log(`👨✈️ Driver ${driverId} auto-connected with socket ${client.id}`);
      this.logger.log(`📊 Current connected drivers: ${this.connectedDrivers.size}`);
      
      // Send connection confirmation
      client.emit('connected', {
        driverId,
        message: 'Connected successfully',
        timestamp: Date.now()
      });
    }
    
    this.logger.log(`🔌 Connection details:`, {
      userAgent: client.handshake.headers['user-agent'],
      origin: client.handshake.headers.origin,
      namespace: client.nsp.name,
      query: client.handshake.query,
      auth: { driverId: driverId ? 'present' : 'missing', token: token ? 'present' : 'missing' }
    });
    
    // Log total connections in namespace
    const totalConnections = this.server?.sockets?.size || 0;
    this.logger.log(`📊 Total connections in /rides namespace: ${totalConnections}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`🔌 Client disconnected: ${client.id}`);

    // Remove from users
    for (const [userId, connection] of this.connectedUsers.entries()) {
      if (connection.socketId === client.id) {
        this.connectedUsers.delete(userId);
        this.logger.log(`👤 User ${userId} disconnected`);
        break;
      }
    }

    // Remove from drivers
    for (const [driverId, connection] of this.connectedDrivers.entries()) {
      if (connection.socketId === client.id) {
        this.connectedDrivers.delete(driverId);
        this.logger.log(`🚗 Driver ${driverId} disconnected`);
        break;
      }
    }
  }

  @SubscribeMessage('user:connect')
  handleUserConnect(
    @ConnectedSocket() client: Socket,
    @MessageBody() userId: string,
  ) {
    this.connectedUsers.set(userId, {
      socketId: client.id,
      lastHeartbeat: Date.now()
    });

    this.logger.log(`👤 User ${userId} connected with socket ${client.id}`);

    client.emit('connected', {
      userId,
      message: 'Connected successfully',
    });
  }

  @SubscribeMessage('driver:connect')
  handleDriverConnect(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: any,
  ) {
    const driverId =
      typeof payload === 'string'
        ? payload
        : payload.driverAccountId || payload.accountId || payload.driverId;

    if (!driverId) {
      this.logger.error('🚨 Driver connection failed: No driverId provided in payload', payload);
      client.emit('connection-error', { message: 'Driver ID is required' });
      return;
    }

    this.connectedDrivers.set(driverId, {
      socketId: client.id,
      lastHeartbeat: Date.now()
    });

    this.logger.log(`👨‍✈️ Driver ${driverId} connected with socket ${client.id}`);
    this.logger.log(`📊 Current connected drivers: ${this.connectedDrivers.size}`);
    
    // Log all connected drivers for debugging
    const allDrivers = Array.from(this.connectedDrivers.keys());
    this.logger.log(`📊 All connected driver IDs: [${allDrivers.join(', ')}]`);

    client.emit('connected', {
      driverId,
      message: 'Connected successfully',
    });
  }

  @SubscribeMessage('user:heartbeat')
  handleUserHeartbeat(
    @ConnectedSocket() client: Socket,
    @MessageBody() userId: string,
  ) {
    const connection = this.connectedUsers.get(userId);
    if (connection && connection.socketId === client.id) {
      connection.lastHeartbeat = Date.now();
      client.emit('heartbeat-ack', { timestamp: Date.now() });
    } else {
      // Re-register if connection not found or socket mismatch
      this.connectedUsers.set(userId, {
        socketId: client.id,
        lastHeartbeat: Date.now()
      });
      client.emit('heartbeat-ack', { timestamp: Date.now(), reconnected: true });
    }
  }

  @SubscribeMessage('driver:heartbeat')
  handleDriverHeartbeat(
    @ConnectedSocket() client: Socket,
    @MessageBody() driverId: string,
  ) {
    const connection = this.connectedDrivers.get(driverId);
    if (connection && connection.socketId === client.id) {
      connection.lastHeartbeat = Date.now();
      client.emit('heartbeat-ack', { timestamp: Date.now() });
      this.logger.debug(`💓 Driver ${driverId} heartbeat updated`);
    } else {
      // Re-register if connection not found or socket mismatch
      this.logger.warn(`🔄 Driver ${driverId} heartbeat with socket mismatch - re-registering`);
      this.connectedDrivers.set(driverId, {
        socketId: client.id,
        lastHeartbeat: Date.now()
      });
      client.emit('heartbeat-ack', { timestamp: Date.now(), reconnected: true });
    }
  }

  // Main method used by driver matching service
  notifyRideToDrivers(driverIds: string[], rideData: any) {
    let sent = 0;
    const failed: string[] = [];

    driverIds.forEach((driverId) => {
      const connection = this.connectedDrivers.get(driverId);

      if (connection) {
        try {
          // Use the namespace server's sockets map
          const socket = this.server?.sockets?.get(connection.socketId);
          
          if (socket && socket.connected) {
            const payload = {
              rideId: rideData.id,
              rideNumber: rideData.rideId,
              pickup: {
                location: rideData.pickupLocation,
                latitude: rideData.pickupLatitude,
                longitude: rideData.pickupLongitude,
              },
              dropoff: {
                location: rideData.dropoffLocation,
                latitude: rideData.dropoffLatitude,
                longitude: rideData.dropoffLongitude,
              },
              fare: {
                estimated: rideData.estimatedFare,
                commission: rideData.commissionAmount || 0,
                earnings: rideData.estimatedFare - (rideData.commissionAmount || 0),
              },
              distance: rideData.distance,
              duration: rideData.duration,
              serviceType: rideData.serviceType?.name,
              vehicleType: rideData.vehicleType?.name,
              transmissionType: rideData.transmissionType?.type,
              scheduledAt: rideData.scheduledAt,
              specialInstructions: rideData.specialInstructions,
              user: rideData.userAccount ? {
                id: rideData.userAccount.id,
                name: `${rideData.userAccount.userDetail?.firstName || ''} ${rideData.userAccount.userDetail?.lastName || ''}`.trim(),
                phone: rideData.userAccount.phoneNumber,
                profilePicture: rideData.userAccount.userDetail?.profilePicture || null,
                totalRides: rideData.userAccount.userDetail?.totalRides || 0,
              } : null,
              timestamp: Date.now(),
            };

            socket.emit('ride:request', payload);
            sent++;
            this.logger.debug(`✅ Ride request sent to driver ${driverId}`);
          } else {
            failed.push(driverId);
            this.logger.warn(`Driver ${driverId} socket not connected or not found`);
          }
        } catch (error) {
          failed.push(driverId);
          this.logger.error(`Error sending to driver ${driverId}: ${error.message}`);
        }
      } else {
        failed.push(driverId);
        this.logger.warn(`Driver ${driverId} not connected to WebSocket`);
      }
    });

    this.logger.log(`📤 WebSocket delivery: ${sent}/${driverIds.length} successful, ${failed.length} failed`);
    return { sent, failed };
  }

  // Notify drivers that ride is no longer available
  notifyRideNoLongerAvailable(driverId: string, rideId: string) {
    const connection = this.connectedDrivers.get(driverId);
    if (connection) {
      this.server
        .to(connection.socketId)
        .emit('ride:no-longer-available', {
          rideId,
          reason: 'accepted_by_another_driver',
          timestamp: Date.now(),
        });
      
      this.logger.log(`Notified driver ${driverId} that ride ${rideId} is no longer available`);
    }
  }

  // Notify multiple drivers that ride is no longer available
  notifyMultipleDriversRideUnavailable(driverIds: string[], rideId: string) {
    let notifiedCount = 0;
    
    driverIds.forEach((driverId) => {
      const connection = this.connectedDrivers.get(driverId);
      if (connection) {
        this.server
          .to(connection.socketId)
          .emit('ride:no-longer-available', {
            rideId,
            reason: 'accepted_by_another_driver',
            shouldDismissFloatingScreen: true,
            timestamp: Date.now(),
          });
        notifiedCount++;
      }
    });
    
    this.logger.log(`Notified ${notifiedCount}/${driverIds.length} drivers that ride ${rideId} is no longer available`);
  }

  // Notify driver that ride is cancelled - for dismissing floating accept screen
  notifyRideCancelledToDriver(driverId: string, cancellationData: any) {
    const connection = this.connectedDrivers.get(driverId);
    if (connection) {
      this.server
        .to(connection.socketId)
        .emit('ride:cancelled', {
          ...cancellationData,
          action: 'dismiss_floating_screen',
          timestamp: Date.now(),
        });
      
      this.logger.log(`Notified driver ${driverId} that ride ${cancellationData.rideId} is cancelled - should dismiss floating screen`);
      return true; // Return success status
    } else {
      this.logger.warn(`Driver ${driverId} not connected to WebSocket for ride cancellation notification`);
      return false; // Return failure status
    }
  }

  // Notify multiple drivers that ride is cancelled - for dismissing floating accept screens
  notifyMultipleDriversRideCancelled(driverIds: string[], cancellationData: any): { notified: number; total: number } {
    let notifiedCount = 0;
    
    driverIds.forEach((driverId) => {
      const connection = this.connectedDrivers.get(driverId);
      if (connection) {
        this.server
          .to(connection.socketId)
          .emit('ride:cancelled', {
            ...cancellationData,
            action: 'dismiss_floating_screen',
            timestamp: Date.now(),
          });
        notifiedCount++;
      }
    });
    
    this.logger.log(`Notified ${notifiedCount}/${driverIds.length} drivers that ride ${cancellationData.rideId} is cancelled - should dismiss floating screens`);
    return { notified: notifiedCount, total: driverIds.length };
  }

  // Send ride countdown updates to drivers
  sendRideCountdownToDrivers(driverIds: string[], rideId: string, remainingSeconds: number) {
    let sent = 0;
    
    driverIds.forEach((driverId) => {
      const connection = this.connectedDrivers.get(driverId);
      if (connection) {
        const socket = this.server?.sockets?.get(connection.socketId);
        if (socket && socket.connected) {
          socket.emit('ride:countdown', {
            rideId,
            remainingSeconds,
            timestamp: Date.now(),
          });
          sent++;
        }
      }
    });
    
    this.logger.debug(`📊 Countdown sent to ${sent}/${driverIds.length} drivers: ${remainingSeconds}s remaining`);
    return sent;
  }

  // Start countdown timer for a ride
  startRideCountdown(driverIds: string[], rideId: string, timeoutSeconds: number = 150) {
    const startTime = Date.now();
    const endTime = startTime + (timeoutSeconds * 1000);
    
    const countdownInterval = setInterval(() => {
      const now = Date.now();
      const remainingMs = endTime - now;
      const remainingSeconds = Math.max(0, Math.ceil(remainingMs / 1000));
      
      if (remainingSeconds <= 0) {
        clearInterval(countdownInterval);
        // Final timeout will be handled by the existing timeout logic
        return;
      }
      
      // Send countdown every 5 seconds, or every second in the last 10 seconds
      const shouldSend = remainingSeconds <= 10 || remainingSeconds % 5 === 0;
      
      if (shouldSend) {
        this.sendRideCountdownToDrivers(driverIds, rideId, remainingSeconds);
      }
    }, 1000); // Check every second
    
    this.logger.log(`⏰ Started countdown for ride ${rideId}: ${timeoutSeconds}s`);
    return countdownInterval;
  }
  notifyRideTimeoutToDrivers(driverIds: string[], rideId: string): { notified: number; total: number } {
    let notifiedCount = 0;
    
    driverIds.forEach((driverId) => {
      const connection = this.connectedDrivers.get(driverId);
      if (connection) {
        this.server
          .to(connection.socketId)
          .emit('ride:timeout', {
            rideId,
            reason: 'timeout',
            action: 'dismiss_floating_screen',
            shouldDismissFloatingScreen: true,
            message: 'Ride request has timed out',
            timestamp: Date.now(),
          });
        notifiedCount++;
      }
    });
    
    this.logger.log(`Notified ${notifiedCount}/${driverIds.length} drivers that ride ${rideId} timed out - should dismiss floating screens`);
    return { notified: notifiedCount, total: driverIds.length };
  }

  @SubscribeMessage('driver:location')
  handleDriverLocation(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    data: {
      driverId: string;
      latitude: number;
      longitude: number;
      rideId?: string;
    },
  ) {
    const locationData = {
      latitude: data.latitude,
      longitude: data.longitude,
      timestamp: Date.now(),
    };

    this.liveTrackingGateway.handleDriverLocationUpdate(
      client,
      {
        driverId: data.driverId,
        location: locationData,
        rideId: data.rideId,
      },
    );

    if (data.rideId) {
      client
        .to(`ride:${data.rideId}`)
        .emit('location:driver-update', {
          driverId: data.driverId,
          location: locationData,
          timestamp: Date.now(),
        });
    }
  }

  @SubscribeMessage('ride:track-driver')
  handleTrackDriver(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    data: {
      userId: string;
      rideId: string;
      driverId: string;
    },
  ) {
    client.join(`ride:${data.rideId}`);

    client.emit('tracking:started', {
      rideId: data.rideId,
      driverId: data.driverId,
    });
  }

  @SubscribeMessage('ride:stop-tracking')
  handleStopTracking(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { rideId: string },
  ) {
    client.leave(`ride:${data.rideId}`);
    client.emit('tracking:stopped', {
      rideId: data.rideId,
    });
  }

  @SubscribeMessage('ride:cancellation-acknowledged')
  handleRideCancellationAcknowledged(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { driverId: string; rideId: string; rideUuid: string },
  ) {
    this.logger.log(`Driver ${data.driverId} acknowledged cancellation of ride ${data.rideId}`);
    
    // Send acknowledgment back to driver
    client.emit('ride:cancellation-ack', {
      rideId: data.rideId,
      rideUuid: data.rideUuid,
      acknowledged: true,
      timestamp: Date.now(),
    });
  }

  sendNotificationToUser(
    userId: string,
    notification: any,
  ) {
    const connection = this.connectedUsers.get(userId);
    if (connection) {
      this.server
        .to(connection.socketId)
        .emit('notification:new', notification);
    } else {
      this.logger.warn(`User ${userId} not connected to WebSocket`);
    }
  }

  sendNotificationToDriver(
    driverId: string,
    notification: any,
  ) {
    const connection = this.connectedDrivers.get(driverId);
    if (connection) {
      this.server
        .to(connection.socketId)
        .emit('notification:new', notification);
    } else {
      this.logger.warn(`Driver ${driverId} not connected to WebSocket`);
    }
  }

  // Send ride status updates to user with complete data (matching getMyRide API)
  notifyRideStatusToUser(userId: string, rideData: any) {
    const connection = this.connectedUsers.get(userId);
    if (connection) {
      this.server.to(connection.socketId).emit('ride:status-update', {
        ...rideData,
        serviceType: rideData.serviceType,
        vehicleType: rideData.vehicleType,
        transmissionType: rideData.transmissionType,
        userAccount: rideData.userAccount ? {
          id: rideData.userAccount.id,
          phoneNumber: rideData.userAccount.phoneNumber,
          userDetail: rideData.userAccount.userDetail,
        } : null,
        driverAccount: rideData.driverAccount ? {
          id: rideData.driverAccount.id,
          phoneNumber: rideData.driverAccount.phoneNumber,
          driver: rideData.driverAccount.driver,
        } : null,
        fareBreakdown: rideData.fareBreakdown,
        timestamp: Date.now(),
      });
      this.logger.log(`Ride status '${rideData.status}' sent to user ${userId}`);
    } else {
      this.logger.warn(`User ${userId} not connected to Ride WebSocket`);
    }
  }

  getConnectionStatus() {
    return {
      users: this.connectedUsers.size,
      drivers: this.connectedDrivers.size,
    };
  }

  // Cleanup on module destroy
  onModuleDestroy() {
    // No cleanup interval to clear
  }
}