/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ServiceType } from './entities/service-type.entity';
import { ServiceTypeCity } from './entities/service-type-city.entity';
import { ServiceTypeVehicle } from './entities/service-type-vehicle.entity';
import { TransmissionType } from '../transmission-type/entities/transmission-type.entity';
import { VehicleTypeTransmission } from '../vehicle-types/entities/vehicle-type-transmission.entity';
import { ServiceTypesController } from './service-types.controller';
import { ServiceTypesService } from './service-types.service';

@Module({
  imports: [TypeOrmModule.forFeature([ServiceType, ServiceTypeCity, ServiceTypeVehicle, TransmissionType, VehicleTypeTransmission])],
  controllers: [ServiceTypesController],
  providers: [ServiceTypesService],
  exports: [ServiceTypesService],
})
export class ServiceTypesModule {}

