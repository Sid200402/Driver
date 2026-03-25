/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CacheService } from '../../core/services/cache.service';
import { QueryBuilderService } from '../../core/services/query-builder.service';
import { VehicleType } from './entities/vehicle-type.entity';
import { VehicleTypeTransmission } from './entities/vehicle-type-transmission.entity';
import { VehicleTypesController } from './vehicle-types.controller';
import { VehicleTypesService } from './vehicle-types.service';

@Module({
  imports: [TypeOrmModule.forFeature([VehicleType, VehicleTypeTransmission])],
  controllers: [VehicleTypesController],
  providers: [
    {
      provide: 'IVehicleTypesService',
      useClass: VehicleTypesService,
    },

  ],
  exports: [TypeOrmModule, 'IVehicleTypesService'],
})
export class VehicleTypesModule {}

