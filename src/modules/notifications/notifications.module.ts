/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { BullModule } from '@nestjs/bull';
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NotificationQueueService } from '../../core/services/notification-queue.service';
import { Notification } from './entities/notification.entity';
import { GlobalParameter } from '../global-parameters/entities/global-parameter.entity';
import { Account } from '../account/entities/account.entity';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';
import { WebsocketModule } from '../websocket/websocket.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Notification, GlobalParameter, Account]),
    BullModule.registerQueue({
      name: 'notification',
    }),
    WebsocketModule,
  ],
  controllers: [NotificationsController],
  providers: [
    {
      provide: 'INotificationsService',
      useClass: NotificationsService,
    },
    NotificationsService,
    NotificationQueueService,
  ],
  exports: ['INotificationsService', NotificationsService],
})
export class NotificationsModule {}


