/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Body, Controller, Delete, Get, Inject, Param, Post, Put, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiParam, ApiQuery } from '@nestjs/swagger';
import { PaginatedResult } from '../../core/interfaces/paginated-result.interface';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import { Roles } from '../../core/decorators/roles.decorator';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { ResponseMessage } from '../../core/decorators/response-message.decorator';
import { Serialize } from '../../core/interceptors/serialize.interceptor';
import { UserRoles } from '../../shared/enums/accouts.enum';
import { EmptyResponseDto } from '../../shared/dto/base-response.dto';
import { CreateMaintenanceHistoryDto, UpdateMaintenanceHistoryDto } from './dto/maintenance-history.dto';
import { CreateMaintenanceDto, UpdateMaintenanceConfigDto } from './dto/maintenance-config.dto';
import { QueryMaintenanceDto } from './dto/query-maintenance.dto';
import { MaintenanceConfigResponseDto, MaintenanceHistoryResponseDto, MaintenanceEnableResponseDto, MaintenanceHistoryPaginationResponseDto } from './dto/maintenance-response.dto';
import { MaintenanceConfig } from './entities/maintenance.entity';
import { MaintenanceHistory } from './entities/maintenanceHistory.entity';
import type { IMaintenanceService } from './interfaces/maintenance-service.interface';

@ApiTags('Maintenance')
@Controller('maintenance')
export class MaintenanceController {
  constructor(
    @Inject('IMaintenanceService')
    private readonly maintenanceService: IMaintenanceService,
  ) { }

  @Get('status')
  @ApiOperation({ summary: 'Get maintenance status (Public)' })
  @ApiResponse({ type: MaintenanceConfigResponseDto, description: 'Current maintenance configuration' })
  @Serialize(MaintenanceConfigResponseDto)
  @ResponseMessage('DATA_004')
  getMaintenanceStatus(): Promise<MaintenanceConfig> {
    return this.maintenanceService.getMaintenanceConfig();
  }

  @Get('config')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @ApiOperation({ summary: 'Get maintenance configuration (Admin/Staff)' })
  @ApiResponse({ type: MaintenanceConfigResponseDto, description: 'Maintenance configuration details' })
  @ApiBearerAuth()
  @Serialize(MaintenanceConfigResponseDto)
  @ResponseMessage('DATA_004')
  getMaintenanceConfig(): Promise<MaintenanceConfig> {
    return this.maintenanceService.getMaintenanceConfig();
  }

  @Put('config')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN)
  @ApiOperation({ summary: 'Update maintenance configuration (Admin only)' })
  @ApiResponse({ type: MaintenanceConfigResponseDto, description: 'Updated maintenance configuration' })
  @ApiBearerAuth()
  @Serialize(MaintenanceConfigResponseDto)
  @ResponseMessage('DATA_002')
  updateMaintenanceConfig(
    @Body() updateDto: UpdateMaintenanceConfigDto,
    @CurrentUser('id') userId: string,
  ): Promise<MaintenanceConfig> {
    return this.maintenanceService.updateMaintenanceConfig(updateDto, userId);
  }

  @Post('enable')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN)
  @ApiOperation({ summary: 'Enable maintenance mode (Admin only)' })
  @ApiResponse({ type: MaintenanceEnableResponseDto, description: 'Maintenance enabled successfully' })
  @ApiBearerAuth()
  @Serialize(MaintenanceEnableResponseDto)
  @ResponseMessage('DATA_001')
  enableMaintenance(
    @Body() createDto: CreateMaintenanceDto,
    @CurrentUser('id') userId: string,
  ): Promise<{ config: MaintenanceConfig; history: MaintenanceHistory }> {
    return this.maintenanceService.enableMaintenance(createDto, userId);
  }

  @Post('disable')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN)
  @ApiOperation({ summary: 'Disable maintenance mode (Admin only)' })
  @ApiResponse({ type: MaintenanceEnableResponseDto, description: 'Maintenance disabled successfully' })
  @ApiBearerAuth()
  @Serialize(MaintenanceEnableResponseDto)
  @ResponseMessage('DATA_002')
  disableMaintenance(
    @CurrentUser('id') userId: string,
  ): Promise<{ config: MaintenanceConfig; history: MaintenanceHistory }> {
    return this.maintenanceService.disableMaintenance(userId);
  }

  @Post('history')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN)
  @ApiOperation({ summary: 'Create maintenance history record (Admin only)' })
  @ApiResponse({ type: MaintenanceHistoryResponseDto, description: 'Maintenance history created' })
  @ApiBearerAuth()
  @Serialize(MaintenanceHistoryResponseDto)
  @ResponseMessage('DATA_001')
  createMaintenanceHistory(
    @Body() createDto: CreateMaintenanceHistoryDto,
    @CurrentUser('id') userId: string,
  ): Promise<MaintenanceHistory> {
    return this.maintenanceService.createMaintenanceHistory(createDto, userId);
  }

  @Get('history')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @ApiOperation({ summary: 'Get maintenance history (Admin/Staff)' })
  @ApiResponse({ type: MaintenanceHistoryPaginationResponseDto, description: 'Paginated maintenance history' })
  @ApiQuery({ name: 'limit', required: false, type: Number, description: 'Number of records per page' })
  @ApiQuery({ name: 'offset', required: false, type: Number, description: 'Number of records to skip' })
  @ApiQuery({ name: 'status', required: false, enum: ['ACTIVE', 'INACTIVE', 'DELETED'], description: 'Filter by status' })
  @ApiBearerAuth()
  @Serialize(MaintenanceHistoryPaginationResponseDto)
  @ResponseMessage('DATA_004')
  findAllMaintenanceHistory(@Query() query: QueryMaintenanceDto): Promise<PaginatedResult<MaintenanceHistory>> {
    return this.maintenanceService.findAllMaintenanceHistory(query);
  }

  @Get('history/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @ApiOperation({ summary: 'Get maintenance history by ID (Admin/Staff)' })
  @ApiParam({ name: 'id', description: 'Maintenance history ID' })
  @ApiResponse({ type: MaintenanceHistoryResponseDto, description: 'Maintenance history details' })
  @ApiBearerAuth()
  @Serialize(MaintenanceHistoryResponseDto)
  @ResponseMessage('DATA_004')
  findMaintenanceHistoryById(@Param('id') id: string): Promise<MaintenanceHistory> {
    return this.maintenanceService.findMaintenanceHistoryById(id);
  }

  @Put('history/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN)
  @ApiOperation({ summary: 'Update maintenance history (Admin only)' })
  @ApiParam({ name: 'id', description: 'Maintenance history ID' })
  @ApiResponse({ type: MaintenanceHistoryResponseDto, description: 'Updated maintenance history' })
  @ApiBearerAuth()
  @Serialize(MaintenanceHistoryResponseDto)
  @ResponseMessage('DATA_002')
  updateMaintenanceHistory(
    @Param('id') id: string,
    @Body() updateDto: UpdateMaintenanceHistoryDto,
    @CurrentUser('id') userId: string,
  ): Promise<MaintenanceHistory> {
    return this.maintenanceService.updateMaintenanceHistory(id, updateDto, userId);
  }

  @Delete('history/:id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN)
  @ApiOperation({ summary: 'Delete maintenance history (Admin only)' })
  @ApiParam({ name: 'id', description: 'Maintenance history ID' })
  @ApiResponse({ type: EmptyResponseDto, description: 'Maintenance history deleted' })
  @ApiBearerAuth()
  @ResponseMessage('DATA_003')
  async removeMaintenanceHistory(@Param('id') id: string): Promise<{ data: Record<string, never> }> {
    await this.maintenanceService.removeMaintenanceHistory(id);
    return { data: {} };
  }
}