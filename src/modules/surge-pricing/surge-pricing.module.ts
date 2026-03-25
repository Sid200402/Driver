/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SurgePricing } from './entities/surge-pricing.entity';
import { SurgePricingService } from './surge-pricing.service';
import { SurgePricingController } from './surge-pricing.controller';

@Module({
  imports: [TypeOrmModule.forFeature([SurgePricing])],
  controllers: [SurgePricingController],
  providers: [SurgePricingService],
  exports: [SurgePricingService],
})
export class SurgePricingModule { }

