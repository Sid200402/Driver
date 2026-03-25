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
import { Serialize } from '../../core/interceptors/serialize.interceptor';
import type { IUser } from '../../core/interfaces/user.interface';
import { EmptyResponseDto } from '../../shared/dto/base-response.dto';
import { UserRoles } from '../../shared/enums/accouts.enum';
import { PermissionType } from '../../shared/enums/permissions.enum';
import { DefaultStatus } from '../../shared/enums/status.enum';
import { CommissionMasterService } from './commission-master.service';
import { CreateCommissionRuleDto } from './dto/create-commission-rule.dto';
import { QueryCommissionRuleDto } from './dto/query-commission-rule.dto';
import { QueryDriverCommissionDto } from './dto/query-driver-commission.dto';
import { QueryDriverCommissionListDto } from './dto/query-driver-commission-list.dto';
import { UpdateCommissionRuleDto } from './dto/update-commission-rule.dto';
import { CalculateCommissionDto } from './dto/calculate-commission.dto';
import { ServiceTypesService } from '../service-types/service-types.service';

@ApiTags('Commission Master')
@Controller('commission-master')
@UseGuards(JwtAuthGuard, RolesGuard)
export class CommissionMasterController {
  constructor(
    private readonly commissionMasterService: CommissionMasterService,
    private readonly serviceTypesService: ServiceTypesService,
  ) { }

  @Get('driver/commission-list')
  @ResponseMessage('DATA_004')
  @Roles(UserRoles.DRIVER)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all available commission configurations for driver selection' })
  async getDriverCommissionList(
    @Query() query: QueryDriverCommissionListDto,
  ) {
    const result = await this.commissionMasterService.getDriverCommissionList(query);
    return { data: result.data, total: result.total };
  }

  @Post('driver/calculate')
  @ResponseMessage('DATA_004')
  @Roles(UserRoles.DRIVER)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Calculate commission for a ride configuration' })
  async calculateCommission(
    @Body() dto: CalculateCommissionDto,
  ) {
    const calculation = await this.commissionMasterService.calculateCommission(dto);
    return { data: calculation };
  }

  @Get('driver/service-types')
  @ResponseMessage('DATA_004')
  @Roles(UserRoles.DRIVER)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all active service types for driver' })
  async getServiceTypes() {
    const result = await this.serviceTypesService.findAll({ status: [DefaultStatus.ACTIVE], limit: 100, offset: 0 });
    return { data: result.data };
  }

  @Get('driver/earnings')
  @ResponseMessage('DATA_004')
  @Roles(UserRoles.DRIVER)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get driver commission earnings by service type' })
  async getDriverEarnings(
    @Query() query: QueryDriverCommissionDto,
    @CurrentUser() user: IUser,
  ) {
    const earnings = await this.commissionMasterService.getDriverEarnings(user.id, query);
    return { data: earnings };
  }

  @Get('stats')
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_004')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'commission')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get commission statistics' })
  async getStats() {
    const stats = await this.commissionMasterService.getStats();
    return { data: stats };
  }

  @Get()
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_004')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'commission')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all commission rules' })
  async findAll(@Query() query: QueryCommissionRuleDto) {
    const result = await this.commissionMasterService.findAll(query);
    return { data: result.data, total: result.total };
  }

  @Get(':id')
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_004')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'commission')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get commission rule by ID' })
  async findOne(@Param('id') id: string) {
    const commissionRule = await this.commissionMasterService.findOne(id);
    return { data: commissionRule };
  }

  @Post()
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_001')
  @Serialize(EmptyResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.CREATE, 'commission')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create commission rule' })
  async create(
    @Body() createDto: CreateCommissionRuleDto,
    @CurrentUser() user: IUser,
  ): Promise<{ data: Record<string, never> }> {
    createDto.createdBy = user.id;
    createDto.updatedBy = user.id;
    await this.commissionMasterService.create(createDto);
    return { data: {} };
  }

  @Patch(':id')
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_002')
  @Serialize(EmptyResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'commission')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update commission rule' })
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdateCommissionRuleDto,
    @CurrentUser() user: IUser,
  ): Promise<{ data: Record<string, never> }> {
    updateDto.updatedBy = user.id;
    await this.commissionMasterService.update(id, updateDto);
    return { data: {} };
  }

  @Patch(':id/:status')
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_002')
  @Serialize(EmptyResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'commission')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update commission rule status' })
  async status(
    @Param('id') id: string,
    @Param('status') status: DefaultStatus,
    @CurrentUser() user: IUser,
  ): Promise<{ data: Record<string, never> }> {
    await this.commissionMasterService.status(id, status, user.id);
    return { data: {} };
  }
}
