/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TaxMaster } from './entities/tax-master.entity';
import { TaxMasterController } from './tax-master.controller';
import { TaxMasterService } from './tax-master.service';

@Module({
  imports: [TypeOrmModule.forFeature([TaxMaster])],
  controllers: [TaxMasterController],
  providers: [TaxMasterService],
  exports: [TaxMasterService],
})
export class TaxMasterModule {}


