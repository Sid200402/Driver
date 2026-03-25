/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SerialNumber } from './entities/serial-number.entity';
import { SerialNumberController } from './serial-number.controller';
import { SerialNumberService } from './serial-number.service';

@Module({
  imports: [TypeOrmModule.forFeature([SerialNumber])],
  controllers: [SerialNumberController],
  providers: [SerialNumberService],
  exports: [SerialNumberService],
})
export class SerialNumberModule {}


