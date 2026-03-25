/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CarCompanyService } from './car-company.service';
import { CarCompanyController } from './car-company.controller';
import { CarCompany } from './entities/car-company.entity';

@Module({
  imports: [TypeOrmModule.forFeature([CarCompany])],
  controllers: [CarCompanyController],
  providers: [CarCompanyService],
  exports: [CarCompanyService],
})
export class CarCompanyModule {}
