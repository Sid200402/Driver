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
import { Logger } from '@nestjs/common';
import { LiveTrackingService } from './live-tracking.service';

interface LocationData {
  latitude: number;
  longitude: number;
  accuracy?: number;
  heading?: number;
  speed?: number;
  timestamp: number;
}

@WebSocketGateway({
  cors: { origin: '*', credentials: true },
  namespace: '/live-tracking',
})
export class LiveTrackingGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(LiveTrackingGateway.name);
  private driverSessions = new Map<string, string>();
  private userSessions = new Map<string, string>();

  constructor(private readonly liveTrackingService: LiveTrackingService) {}

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
    this.cleanupClientSessions(client.id);
  }

  @SubscribeMessage('driver:join')
  async handleDriverJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { driverId: string; rideId?: string }
  ) {
    this.driverSessions.set(data.driverId, client.id);
    client.join(`driver:${data.driverId}`);
    
    if (data.rideId) {
      client.join(`ride:${data.rideId}`);
    }

    client.emit('tracking:joined', { type: 'driver', id: data.driverId });
  }

  @SubscribeMessage('user:join')
  async handleUserJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { userId: string; rideId?: string }
  ) {
    this.userSessions.set(data.userId, client.id);
    client.join(`user:${data.userId}`);
    
    if (data.rideId) {
      client.join(`ride:${data.rideId}`);
    }

    client.emit('tracking:joined', { type: 'user', id: data.userId });
  }

  @SubscribeMessage('driver:location-update')
  async handleDriverLocationUpdate(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { driverId: string; location: LocationData; rideId?: string }
  ) {
    try {
      // Update cache (fast, real-time)
      await this.liveTrackingService.updateDriverLocation(data.driverId, data.location);

      // Broadcast to users tracking this ride
      if (data.rideId) {
        client.to(`ride:${data.rideId}`).emit('location:driver-update', {
          driverId: data.driverId,
          location: data.location,
          timestamp: Date.now(),
        });
      }
    } catch (error) {
      client.emit('error', { message: 'Failed to update location' });
    }
  }

  @SubscribeMessage('user:location-update')
  async handleUserLocationUpdate(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { userId: string; location: LocationData; rideId?: string }
  ) {
    try {
      await this.liveTrackingService.updateUserLocation(data.userId, data.location);

      // Broadcast to driver tracking this ride
      if (data.rideId) {
        client.to(`ride:${data.rideId}`).emit('location:user-update', {
          userId: data.userId,
          location: data.location,
          timestamp: Date.now(),
        });
      }
    } catch (error) {
      client.emit('error', { message: 'Failed to update location' });
    }
  }

  @SubscribeMessage('map:get-nearby-drivers')
  async handleGetNearbyDrivers(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { latitude: number; longitude: number; radius: number }
  ) {
    try {
      const nearbyDrivers = await this.liveTrackingService.getNearbyDrivers(
        data.latitude,
        data.longitude,
        data.radius
      );

      client.emit('map:nearby-drivers', { drivers: nearbyDrivers });
    } catch (error) {
      client.emit('error', { message: 'Failed to get nearby drivers' });
    }
  }

  private cleanupClientSessions(socketId: string) {
    for (const [driverId, clientSocketId] of this.driverSessions.entries()) {
      if (clientSocketId === socketId) {
        this.driverSessions.delete(driverId);
        break;
      }
    }
  }
}