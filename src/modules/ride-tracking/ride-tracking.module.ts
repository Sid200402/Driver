/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RideLocationHistory } from './entities/ride-location-history.entity';
import { Ride } from '../rides/entities/ride.entity';
import { MapsModule } from '../maps/maps.module';
import { RideTrackingController } from './ride-tracking.controller';
import { RideTrackingService } from './ride-tracking.service';
import { RideTrackingGateway } from './ride-tracking.gateway';

@Module({
  imports: [
    TypeOrmModule.forFeature([RideLocationHistory, Ride]),
    MapsModule,
  ],
  controllers: [RideTrackingController],
  providers: [RideTrackingService, RideTrackingGateway],
  exports: [RideTrackingService, RideTrackingGateway],
})
export class RideTrackingModule {}
