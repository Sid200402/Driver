/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DriverLocation } from './entities/driver-location.entity';
import { MapsModule } from '../maps/maps.module';
import { DriverLocationsController } from './driver-locations.controller';
import { DriverLocationsService } from './driver-locations.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([DriverLocation]),
    MapsModule,
  ],
  controllers: [DriverLocationsController],
  providers: [DriverLocationsService],
  exports: [DriverLocationsService],
})
export class DriverLocationsModule {}
