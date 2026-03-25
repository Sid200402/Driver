/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AccountPermission } from '../account-perms/entities/account-perms.entity';
import { Menu } from '../account-perms/entities/menu.entity';
import { Permission } from '../account-perms/entities/permission.entity';
import { StaffDetail } from '../staff-details/entities/staff-detail.entity';
import { DesignationsController } from './designations.controller';
import { DesignationsService } from './designations.service';
import { Designation } from './entities/designation.entity';
import { DesignationPermission } from './entities/designation-permission.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Designation, DesignationPermission, StaffDetail, AccountPermission, Menu, Permission])],
  controllers: [DesignationsController],
  providers: [
    {
      provide: 'IDesignationsService',
      useClass: DesignationsService,
    },
    DesignationsService,
  ],
  exports: ['IDesignationsService', DesignationsService],
})
export class DesignationsModule {}


