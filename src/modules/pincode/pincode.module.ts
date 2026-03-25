/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PincodeController } from './pincode.controller';
import { PincodeService } from './pincode.service';
import { Pincode } from './entities/pincode.entity';
import { Country } from '../country/entities/country.entity';
import { State } from '../state/entities/state.entity';
import { City } from '../city/entities/city.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Pincode, Country, State, City])],
  controllers: [PincodeController],
  providers: [{ provide: 'IPincodeService', useClass: PincodeService }, PincodeService],
  exports: ['IPincodeService', PincodeService],
})
export class PincodeModule {}
