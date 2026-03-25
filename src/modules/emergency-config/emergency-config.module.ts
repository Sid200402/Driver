/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EmergencyConfig } from './entities/emergency-config.entity';
import { EmergencyConfigController } from './emergency-config.controller';
import { EmergencyConfigService } from './emergency-config.service';

@Module({
  imports: [TypeOrmModule.forFeature([EmergencyConfig])],
  controllers: [EmergencyConfigController],
  providers: [EmergencyConfigService],
  exports: [EmergencyConfigService],
})
export class EmergencyConfigModule {}


