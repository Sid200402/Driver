/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable, Logger } from '@nestjs/common';

interface UserConnection {
  userId: string;
  socketId: string;
  userType: 'USER' | 'DRIVER';
  connectedAt: Date;
  lastActivity: Date;
}

@Injectable()
export class ConnectionManagerService {
  private readonly logger = new Logger(ConnectionManagerService.name);
  private connections = new Map<string, UserConnection>();
  private socketToUser = new Map<string, string>();

  addConnection(userId: string, socketId: string, userType: 'USER' | 'DRIVER'): void {
    // Remove existing connection if user reconnects
    this.removeConnectionByUserId(userId);

    const connection: UserConnection = {
      userId,
      socketId,
      userType,
      connectedAt: new Date(),
      lastActivity: new Date(),
    };

    this.connections.set(userId, connection);
    this.socketToUser.set(socketId, userId);
    
    this.logger.log(`${userType} ${userId} connected with socket ${socketId}`);
  }

  removeConnection(socketId: string): void {
    const userId = this.socketToUser.get(socketId);
    if (userId) {
      this.connections.delete(userId);
      this.socketToUser.delete(socketId);
      this.logger.log(`User ${userId} disconnected (socket: ${socketId})`);
    }
  }

  removeConnectionByUserId(userId: string): void {
    const connection = this.connections.get(userId);
    if (connection) {
      this.socketToUser.delete(connection.socketId);
      this.connections.delete(userId);
      this.logger.log(`User ${userId} connection removed`);
    }
  }

  getSocketId(userId: string): string | undefined {
    return this.connections.get(userId)?.socketId;
  }

  getUserId(socketId: string): string | undefined {
    return this.socketToUser.get(socketId);
  }

  isUserConnected(userId: string): boolean {
    return this.connections.has(userId);
  }

  updateActivity(userId: string): void {
    const connection = this.connections.get(userId);
    if (connection) {
      connection.lastActivity = new Date();
    }
  }

  getConnectedUsers(): UserConnection[] {
    return Array.from(this.connections.values());
  }

  getConnectedDrivers(): UserConnection[] {
    return Array.from(this.connections.values()).filter(c => c.userType === 'DRIVER');
  }

  // Cleanup inactive connections (optional)
  cleanupInactiveConnections(maxInactiveMinutes: number = 30): void {
    const cutoff = new Date(Date.now() - maxInactiveMinutes * 60 * 1000);
    const toRemove: string[] = [];

    for (const [userId, connection] of this.connections) {
      if (connection.lastActivity < cutoff) {
        toRemove.push(userId);
      }
    }

    toRemove.forEach(userId => this.removeConnectionByUserId(userId));
    
    if (toRemove.length > 0) {
      this.logger.log(`Cleaned up ${toRemove.length} inactive connections`);
    }
  }
}