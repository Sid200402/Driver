/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import { PermissionsGuard } from '../../core/guards/permissions.guard';
import { Roles } from '../../core/decorators/roles.decorator';
import { Permissions } from '../../core/decorators/permissions.decorator';
import { PermissionType } from '../../shared/enums/permissions.enum';
import { UserRoles } from '../../shared/enums/accouts.enum';
import { SmsConfig } from './entities/sms-config.entity';
import { UpdateSmsConfigDto } from './dto/update-sms-config.dto';
import { DefaultStatus } from '../../shared/enums/status.enum';

@ApiTags('SMS Config')
@Controller('sms-config')
@UseGuards(JwtAuthGuard, RolesGuard)
export class SmsConfigController {
  constructor(
    @InjectRepository(SmsConfig)
    private readonly smsConfigRepository: Repository<SmsConfig>,
  ) { }

  @Get()
  @UseGuards(PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'system_setup')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get SMS configuration' })
  async getSmsConfig() {
    return this.smsConfigRepository.findOne({
      where: { status: DefaultStatus.ACTIVE }
    });
  }

  @Patch()
  @UseGuards(PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'system_setup')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update SMS configuration' })
  async updateSmsConfig(@Body() updateDto: UpdateSmsConfigDto) {
    const config = await this.smsConfigRepository.findOne({
      where: { status: DefaultStatus.ACTIVE }
    });

    if (config) {
      Object.assign(config, updateDto);
      return this.smsConfigRepository.save(config);
    }

    return this.smsConfigRepository.save(
      this.smsConfigRepository.create(updateDto)
    );
  }
}
