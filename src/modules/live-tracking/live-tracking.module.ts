/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LiveTrackingGateway } from './live-tracking.gateway';
import { LiveTrackingService } from './live-tracking.service';
import { LiveTrackingController } from './live-tracking.controller';
import { DriverLocation } from '../driver-locations/entities/driver-location.entity';
import { Driver } from '../drivers/entities/driver.entity';
import { CoreModule } from '../../core/core.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([DriverLocation, Driver]),
    CoreModule,
  ],
  controllers: [LiveTrackingController],
  providers: [LiveTrackingGateway, LiveTrackingService],
  exports: [LiveTrackingGateway, LiveTrackingService],
})
export class LiveTrackingModule {}