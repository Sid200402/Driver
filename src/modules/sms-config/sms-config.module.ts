/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SmsConfig } from './entities/sms-config.entity';
import { GlobalParameter } from '../global-parameters/entities/global-parameter.entity';
import { SmsService } from './sms-config.service';
import { SmsConfigController } from './sms-config.controller';

@Module({
  imports: [TypeOrmModule.forFeature([SmsConfig, GlobalParameter])],
  controllers: [SmsConfigController],
  providers: [
    {
      provide: 'ISmsService',
      useClass: SmsService,
    },
  ],
  exports: ['ISmsService'],
})
export class SmsConfigModule {}
