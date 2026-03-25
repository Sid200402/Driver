/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ServiceTypesModule } from '../service-types/service-types.module';
import { VehicleTypesModule } from '../vehicle-types/vehicle-types.module';
import { TransmissionTypeModule } from '../transmission-type/transmission-type.module';
import { CommissionMasterController } from './commission-master.controller';
import { CommissionMasterService } from './commission-master.service';
import { CommissionRule } from './entities/commission-rule.entity';
import { Ride } from '../rides/entities/ride.entity';
import { TaxMaster } from '../tax-master/entities/tax-master.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([CommissionRule, Ride, TaxMaster]),
    ServiceTypesModule,
    VehicleTypesModule,
    TransmissionTypeModule,
  ],
  controllers: [CommissionMasterController],
  providers: [CommissionMasterService],
  exports: [CommissionMasterService],
})
export class CommissionMasterModule {}

