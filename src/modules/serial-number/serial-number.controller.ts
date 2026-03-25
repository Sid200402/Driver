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
import { CreateSerialNumberDto } from './dto/create-serial-number.dto';
import { QuerySerialNumberDto } from './dto/query-serial-number.dto';
import { UpdateSerialNumberDto } from './dto/update-serial-number.dto';
import { SerialNumberService } from './serial-number.service';

@ApiTags('Serial Number')
@Controller('serial-number')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class SerialNumberController {
  constructor(private readonly serialNumberService: SerialNumberService) { }

  @Get()
  @ResponseMessage('DATA_004')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'serial-number')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all serial numbers' })
  async findAll(@Query() query: QuerySerialNumberDto) {
    const result = await this.serialNumberService.findAll(query);
    return { data: result.data, total: result.total };
  }

  @Get(':id')
  @ResponseMessage('DATA_004')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'serial-number')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get serial number by ID' })
  async findOne(@Param('id') id: string) {
    const serial = await this.serialNumberService.findOne(id);
    return { data: serial };
  }

  @Post()
  @ResponseMessage('DATA_001')
  @Roles(UserRoles.ADMIN)
  @Permissions(PermissionType.CREATE, 'serial-number')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create serial number' })
  async create(
    @Body() createDto: CreateSerialNumberDto,
    @CurrentUser() user: IUser,
  ): Promise<{ data: Record<string, never> }> {
    createDto.createdBy = user.id;
    createDto.updatedBy = user.id;
    await this.serialNumberService.create(createDto);
    return { data: {} };
  }

  @Patch(':id')
  @ResponseMessage('DATA_002')
  @Roles(UserRoles.ADMIN)
  @Permissions(PermissionType.UPDATE, 'serial-number')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update serial number' })
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdateSerialNumberDto,
    @CurrentUser() user: IUser,
  ): Promise<{ data: Record<string, never> }> {
    updateDto.updatedBy = user.id;
    await this.serialNumberService.update(id, updateDto);
    return { data: {} };
  }

  @Patch(':id/:status')
  @ResponseMessage('DATA_002')
  @Roles(UserRoles.ADMIN)
  @Permissions(PermissionType.UPDATE, 'serial-number')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update serial number status' })
  async status(
    @Param('id') id: string,
    @Param('status') status: DefaultStatus,
    @CurrentUser() user: IUser,
  ): Promise<{ data: Record<string, never> }> {
    await this.serialNumberService.status(id, status, user.id);
    return { data: {} };
  }
}


