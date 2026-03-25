/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { Permissions } from '../../core/decorators/permissions.decorator';
import { ResponseMessage } from '../../core/decorators/response-message.decorator';
import { Roles } from '../../core/decorators/roles.decorator';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../core/guards/permissions.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import type { IUser } from '../../core/interfaces/user.interface';
import { UserRoles } from '../../shared/enums/accouts.enum';
import { PermissionType } from '../../shared/enums/permissions.enum';
import { DefaultStatus } from '../../shared/enums/status.enum';
import { CreateEmergencyConfigDto } from './dto/create-emergency-config.dto';
import { QueryEmergencyConfigDto } from './dto/query-emergency-config.dto';
import { UpdateEmergencyConfigDto } from './dto/update-emergency-config.dto';
import { EmergencyConfigService } from './emergency-config.service';

@ApiTags('Emergency Config')
@Controller('emergency-config')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class EmergencyConfigController {
  constructor(private readonly emergencyConfigService: EmergencyConfigService) { }

  @Get()
  @ResponseMessage('DATA_004')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'emergency-config')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all emergency configs' })
  async findAll(@Query() query: QueryEmergencyConfigDto) {
    const result = await this.emergencyConfigService.findAll(query);
    return { data: result.data, total: result.total };
  }

  @Get(':id')
  @ResponseMessage('DATA_004')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'emergency-config')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get emergency config by ID' })
  async findOne(@Param('id') id: string) {
    const emergency = await this.emergencyConfigService.findOne(id);
    return { data: emergency };
  }

  @Post()
  @ResponseMessage('DATA_001')
  @Roles(UserRoles.ADMIN)
  @Permissions(PermissionType.CREATE, 'emergency-config')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create emergency config' })
  async create(
    @Body() createDto: CreateEmergencyConfigDto,
    @CurrentUser() user: IUser,
  ): Promise<{ data: Record<string, never> }> {
    createDto.createdBy = user.id;
    createDto.updatedBy = user.id;
    await this.emergencyConfigService.create(createDto);
    return { data: {} };
  }

  @Patch(':id')
  @ResponseMessage('DATA_002')
  @Roles(UserRoles.ADMIN)
  @Permissions(PermissionType.UPDATE, 'emergency-config')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update emergency config' })
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdateEmergencyConfigDto,
    @CurrentUser() user: IUser,
  ): Promise<{ data: Record<string, never> }> {
    updateDto.updatedBy = user.id;
    await this.emergencyConfigService.update(id, updateDto);
    return { data: {} };
  }

  @Patch(':id/:status')
  @ResponseMessage('DATA_002')
  @Roles(UserRoles.ADMIN)
  @Permissions(PermissionType.UPDATE, 'emergency-config')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update emergency config status' })
  async status(
    @Param('id') id: string,
    @Param('status') status: DefaultStatus,
    @CurrentUser() user: IUser,
  ): Promise<{ data: Record<string, never> }> {
    await this.emergencyConfigService.status(id, status, user.id);
    return { data: {} };
  }
}


