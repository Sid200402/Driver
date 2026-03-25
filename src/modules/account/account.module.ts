/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserIdGeneratorService } from '../../shared/services/user-id-generator.service';
import { PermissionsGuard } from '../../core/guards/permissions.guard';
import { Driver } from '../drivers/entities/driver.entity';
import { DriverService } from '../drivers/entities/driver-service.entity';
import { DriverLocation } from '../driver-locations/entities/driver-location.entity';
import { UserDetail } from '../user-details/entities/user-detail.entity';
import { ApplicationMonitoring } from '../application-monitoring/entities/application-monitoring.entity';
import { GlobalParameter } from '../global-parameters/entities/global-parameter.entity';
import { Wallet } from '../wallet/entities/wallet.entity';
import { StaffDetail } from '../staff-details/entities/staff-detail.entity';
import { AccountPermission } from '../account-perms/entities/account-perms.entity';
import { Menu } from '../account-perms/entities/menu.entity';
import { Permission } from '../account-perms/entities/permission.entity';
import { Designation } from '../designations/entities/designation.entity';
import { DesignationPermission } from '../designations/entities/designation-permission.entity';
import { Session } from '../auth/entities/session.entity';
import { StaffAuditLog } from './entities/staff-audit-log.entity';
import { LiveDashboardModule } from '../live-dashboard/live-dashboard.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { EmailModule } from '../email/email.module';
import { SettingsModule } from '../settings/settings.module';
import { AccountController } from './account.controller';
import { AccountService } from './account.service';
import { Account } from './entities/account.entity';
import { Setting } from '../settings/entities/setting.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Account, UserDetail, Driver, DriverService, ApplicationMonitoring, GlobalParameter, Wallet, DriverLocation, StaffDetail, AccountPermission, Menu, Permission, Designation, DesignationPermission, Session, StaffAuditLog, Setting]),
    LiveDashboardModule,
    NotificationsModule,
    EmailModule,
    SettingsModule,
  ],
  controllers: [AccountController],
  providers: [AccountService, UserIdGeneratorService, PermissionsGuard],
  exports: [AccountService],
})
export class AccountModule {}

