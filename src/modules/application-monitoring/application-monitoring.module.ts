/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PermissionsGuard } from '../../core/guards/permissions.guard';
import { AccountPermission } from '../account-perms/entities/account-perms.entity';
import { ApplicationMonitoringController } from './application-monitoring.controller';
import { ApplicationMonitoringService } from './application-monitoring.service';
import { ApplicationMonitoring } from './entities/application-monitoring.entity';
import { Driver } from '../drivers/entities/driver.entity';
import { Account } from '../account/entities/account.entity';
import { DriverDocument } from '../drivers/entities/driver-document.entity';
import { DriverService } from '../drivers/entities/driver-service.entity';
import { Wallet } from '../wallet/entities/wallet.entity';
import { EmailModule } from '../email/email.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { SettingsModule } from '../settings/settings.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ApplicationMonitoring,
      Driver,
      Account,
      DriverDocument,
      DriverService,
      Wallet,
      AccountPermission,
    ]),
    EmailModule,
    NotificationsModule,
    SettingsModule,
  ],
  controllers: [ApplicationMonitoringController],
  providers: [ApplicationMonitoringService, PermissionsGuard],
  exports: [ApplicationMonitoringService],
})
export class ApplicationMonitoringModule {}

