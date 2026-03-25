/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { Driver } from '../drivers/entities/driver.entity';
import { Account } from '../account/entities/account.entity';
import { Ride } from '../rides/entities/ride.entity';
import { LiveDashboardController } from './live-dashboard.controller';
import { LiveDashboardService } from './live-dashboard.service';
import { LiveDashboardGateway } from './live-dashboard.gateway';

@Module({
  imports: [
    TypeOrmModule.forFeature([Driver, Account, Ride]),
    ScheduleModule.forRoot(),
  ],
  controllers: [LiveDashboardController],
  providers: [LiveDashboardService, LiveDashboardGateway],
  exports: [LiveDashboardService, LiveDashboardGateway],
})
export class LiveDashboardModule {}
