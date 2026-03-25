/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { Permissions } from '../../core/decorators/permissions.decorator';
import { ResponseMessage } from '../../core/decorators/response-message.decorator';
import { Roles } from '../../core/decorators/roles.decorator';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../core/guards/permissions.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import type { IUser } from '../../core/interfaces/user.interface';
import { EmptyResponseDto, PaginatedResponseDto } from '../../shared/dto/base-response.dto';
import { UserRoles } from '../../shared/enums/accouts.enum';
import { PermissionType } from '../../shared/enums/permissions.enum';
import { DefaultStatus } from '../../shared/enums/status.enum';
import { CreateTransmissionTypeDto } from './dto/create-transmission-type.dto';
import { QueryTransmissionTypeDto } from './dto/query-transmission-type.dto';
import { TransmissionTypeResponseDto } from './dto/transmission-type-response.dto';
import { UpdateTransmissionTypeDto } from './dto/update-transmission-type.dto';
import { TransmissionTypeService } from './transmission-type.service';

@ApiTags('Transmission Type')
@Controller('transmission-type')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class TransmissionTypeController {
  constructor(private readonly transmissionTypeService: TransmissionTypeService) { }

  @Get('active')
  @Roles(UserRoles.USER, UserRoles.DRIVER, UserRoles.ADMIN, UserRoles.STAFF)
  @ApiOperation({ summary: 'Get active transmission types for users/drivers' })
  @ApiResponse({ type: PaginatedResponseDto<TransmissionTypeResponseDto> })
  @ResponseMessage('DATA_004')
  async findActive(@Query() query: QueryTransmissionTypeDto) {
    query.status = [DefaultStatus.ACTIVE];
    const result = await this.transmissionTypeService.findAll(query);
    return { data: result.data, total: result.total };
  }

  @Get()
  @ApiOperation({ summary: 'Get all transmission types' })
  @ApiResponse({ type: PaginatedResponseDto<TransmissionTypeResponseDto> })
  @ResponseMessage('DATA_004')
  async findAll(@Query() query: QueryTransmissionTypeDto) {
    const result = await this.transmissionTypeService.findAll(query);
    return { data: result.data, total: result.total };
  }

  @Get(':id')
  @Roles(UserRoles.USER, UserRoles.DRIVER, UserRoles.ADMIN, UserRoles.STAFF)
  @ApiOperation({ summary: 'Get transmission type by ID' })
  @ApiResponse({ type: TransmissionTypeResponseDto })
  @ResponseMessage('DATA_004')
  async findOne(@Param('id') id: string) {
    const transmission = await this.transmissionTypeService.findOne(id);
    return { data: transmission };
  }

  @Post()
  @UseGuards(PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.CREATE, 'master_data')
  @ApiOperation({ summary: 'Create transmission type' })
  @ApiResponse({ type: EmptyResponseDto })
  @ResponseMessage('DATA_001')
  async create(
    @Body() createDto: CreateTransmissionTypeDto,
    @CurrentUser() user: IUser,
  ): Promise<{ data: Record<string, never> }> {
    createDto.createdBy = user.id;
    createDto.updatedBy = user.id;
    await this.transmissionTypeService.create(createDto);
    return { data: {} };
  }

  @Patch(':id')
  @UseGuards(PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'master_data')
  @ApiOperation({ summary: 'Update transmission type' })
  @ApiResponse({ type: EmptyResponseDto })
  @ResponseMessage('DATA_002')
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdateTransmissionTypeDto,
    @CurrentUser() user: IUser,
  ): Promise<{ data: Record<string, never> }> {
    updateDto.updatedBy = user.id;
    await this.transmissionTypeService.update(id, updateDto);
    return { data: {} };
  }

  @Patch(':id/:status')
  @UseGuards(PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'master_data')
  @ApiOperation({ summary: 'Update transmission type status' })
  @ApiResponse({ type: EmptyResponseDto })
  @ResponseMessage('DATA_002')
  async status(
    @Param('id') id: string,
    @Param('status') status: DefaultStatus,
    @CurrentUser() user: IUser,
  ): Promise<{ data: Record<string, never> }> {
    await this.transmissionTypeService.status(id, status, user.id);
    return { data: {} };
  }
}


