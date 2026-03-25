/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TransmissionType } from './entities/transmission-type.entity';
import { TransmissionTypeController } from './transmission-type.controller';
import { TransmissionTypeService } from './transmission-type.service';

@Module({
  imports: [TypeOrmModule.forFeature([TransmissionType])],
  controllers: [TransmissionTypeController],
  providers: [TransmissionTypeService],
  exports: [TransmissionTypeService],
})
export class TransmissionTypeModule {}


