/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Module } from '@nestjs/common';
import { RideGateway } from './ride.gateway';
import { NotificationGateway } from './notification.gateway';
import { LiveTrackingModule } from '../live-tracking/live-tracking.module';

@Module({
  imports: [LiveTrackingModule],
  providers: [RideGateway, NotificationGateway],
  exports: [RideGateway, NotificationGateway],
})
export class WebsocketModule {}
