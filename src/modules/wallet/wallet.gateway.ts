/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { WebSocketGateway, WebSocketServer, OnGatewayConnection, OnGatewayDisconnect } from '@nestjs/websockets';
import { Server } from 'socket.io';

@WebSocketGateway({ cors: { origin: '*' }, namespace: '/wallet' })
export class WalletGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private connectedClients = new Map<string, string>();

  handleConnection(client: any) {
  }

  handleDisconnect(client: any) {
    this.connectedClients.delete(client.id);
  }

  emitWalletTransaction(accountId: string, transaction: any) {
    this.server.emit(`wallet:transaction:${accountId}`, transaction);
  }

  emitWalletBalance(accountId: string, balance: any) {
    this.server.emit(`wallet:balance:${accountId}`, balance);
  }

  emitAllWalletTransactions(transaction: any) {
    this.server.emit('wallet:transaction:all', transaction);
  }
}
