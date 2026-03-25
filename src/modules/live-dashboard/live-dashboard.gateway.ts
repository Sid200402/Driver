/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';

@WebSocketGateway({
  cors: { origin: '*', credentials: true },
  namespace: '/live-dashboard',
})
export class LiveDashboardGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(LiveDashboardGateway.name);

  handleConnection(client: Socket) {
    this.logger.log(`Dashboard client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Dashboard client disconnected: ${client.id}`);
  }

  broadcastStats(stats: any) {
    this.server.emit('dashboard:stats', stats);
  }

  broadcastWalletTransaction(transaction: any) {
    this.server.emit('dashboard:wallet-transaction', transaction);
  }

  broadcastDriverStatus(driverStatus: any) {
    this.server.emit('dashboard:driver-status', driverStatus);
  }

  broadcastRideBooking(ride: any) {
    this.server.emit('dashboard:ride-booking', ride);
  }

  broadcastRideStatusChange(rideStatus: any) {
    this.server.emit('dashboard:ride-status-change', rideStatus);
  }

  broadcastRideTimeout(rideTimeout: any) {
    this.server.emit('dashboard:ride-timeout', rideTimeout);
  }

  broadcastRideCancellation(rideCancellation: any) {
    this.server.emit('dashboard:ride-cancellation', rideCancellation);
  }
}
