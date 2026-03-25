/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger, UseGuards } from '@nestjs/common';
import { RideTrackingService } from './ride-tracking.service';

@WebSocketGateway({
  cors: { origin: '*', credentials: true },
  namespace: '/tracking',
})
export class RideTrackingGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(RideTrackingGateway.name);

  constructor(private readonly trackingService: RideTrackingService) {}

  handleConnection(client: Socket) {
    this.logger.log(`Tracking client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Tracking client disconnected: ${client.id}`);
  }

  @SubscribeMessage('driver:location:update')
  async handleDriverLocationUpdate(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { rideId: string; driverId: string; latitude: number; longitude: number; speed?: number; bearing?: number; accuracy?: number },
  ) {
    try {
      await this.trackingService.updateDriverLocation({
        ...data,
        timestamp: new Date(),
      });
      
      this.server.to(`ride:${data.rideId}`).emit('location:updated', {
        latitude: data.latitude,
        longitude: data.longitude,
        speed: data.speed,
        bearing: data.bearing,
        timestamp: Date.now(),
      });

      return { success: true };
    } catch (error) {
      this.logger.error('Location update failed:', error);
      return { success: false, error: error.message };
    }
  }

  @SubscribeMessage('rider:track:start')
  async handleStartTracking(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { rideId: string; userId: string },
  ) {
    try {
      client.join(`ride:${data.rideId}`);
      
      const trackingData = await this.trackingService.getRideTrackingData(data.rideId);
      
      client.emit('tracking:started', trackingData);
      
      return { success: true };
    } catch (error) {
      this.logger.error('Start tracking failed:', error);
      return { success: false, error: error.message };
    }
  }

  @SubscribeMessage('rider:track:stop')
  handleStopTracking(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { rideId: string },
  ) {
    client.leave(`ride:${data.rideId}`);
    client.emit('tracking:stopped', { rideId: data.rideId });
    return { success: true };
  }

  broadcastLocationUpdate(rideId: string, locationData: any) {
    this.server.to(`ride:${rideId}`).emit('location:updated', locationData);
  }

  broadcastETAUpdate(rideId: string, etaData: any) {
    this.server.to(`ride:${rideId}`).emit('eta:updated', etaData);
  }
}
