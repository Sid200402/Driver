/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GlobalParameter } from './entities/global-parameter.entity';
import { GlobalParametersController } from './global-parameters.controller';
import { GlobalParametersService } from './global-parameters.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([GlobalParameter]),
  ],
  controllers: [GlobalParametersController],
  providers: [GlobalParametersService],
  exports: [GlobalParametersService],
})
export class GlobalParametersModule {}

