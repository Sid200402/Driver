/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CoreModule } from '../../core/core.module';
import { MaintenanceConfig } from './entities/maintenance.entity';
import { MaintenanceHistory } from './entities/maintenanceHistory.entity';
import { MaintenanceController } from './maintenance.controller';
import { MaintenanceService } from './maintenance.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([MaintenanceConfig, MaintenanceHistory]),
    CoreModule,
  ],
  controllers: [MaintenanceController],
  providers: [
    MaintenanceService,
    {
      provide: 'IMaintenanceService',
      useClass: MaintenanceService,
    },
  ],
  exports: [MaintenanceService, 'IMaintenanceService'],
})
export class MaintenanceModule {}