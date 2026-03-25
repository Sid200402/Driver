/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { Permissions } from '../../core/decorators/permissions.decorator';
import { Public } from '../../core/decorators/public.decorator';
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
import { CreateServiceTypeDto, UpdateServiceTypeDto } from './dto/service-type.dto';
import { QueryServiceTypeDto } from './dto/query-service-type.dto';
import { ServiceTypeResponseDto } from './dto/service-type-response.dto';
import { ServiceTypeDetailResponseDto, VehicleTypesListResponseDto, ServiceTypeStatsResponseDto } from './dto/service-type-detail-response.dto';
import { ServiceTypesService } from './service-types.service';

@ApiTags('Service Types')
@Controller('service-types')
export class ServiceTypesController {
  constructor(private readonly serviceTypesService: ServiceTypesService) { }
  @Post('admin')
  @ResponseMessage('DATA_001')
  @Serialize(ServiceTypeDetailResponseDto)
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.CREATE, 'service_types')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: '[ADMIN] Create service type' })
  @ApiResponse({ type: ServiceTypeDetailResponseDto })
  create(
    @Body() createServiceTypeDto: CreateServiceTypeDto,
    @CurrentUser() user: IUser,
  ) {
    createServiceTypeDto.createdBy = user.id;
    createServiceTypeDto.updatedBy = user.id;
    return this.serviceTypesService.create(createServiceTypeDto);
  }

  @Get('car-types')
  @Public()
  @ResponseMessage('DATA_004')
  @Serialize(VehicleTypesListResponseDto)
  @Throttle({ default: { limit: 100, ttl: 60000 } })
  @ApiOperation({ summary: 'Get combined vehicle types for multiple service types' })
  @ApiResponse({ type: VehicleTypesListResponseDto })
  async getVehicleTypesMultiple(@Query('ids') ids: string) {
    return this.serviceTypesService.getVehicleTypesByServiceTypes(ids);
  }

  @Get('vehicle-types/:id')
  @Public()
  @ResponseMessage('DATA_004')
  @Serialize(VehicleTypesListResponseDto)
  @Throttle({ default: { limit: 100, ttl: 60000 } })
  @ApiOperation({ summary: 'Get vehicle types for single service type' })
  @ApiResponse({ type: VehicleTypesListResponseDto })
  async getVehicleTypes(@Param('id') id: string) {
    return this.serviceTypesService.getVehicleTypesByServiceType(id);
  }

  @Get('stats')
  @ResponseMessage('DATA_004')
  @Serialize(ServiceTypeStatsResponseDto)
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'service_types')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get service type statistics' })
  @ApiResponse({ type: ServiceTypeStatsResponseDto })
  async getStats() {
    return this.serviceTypesService.getServiceTypeStats();
  }

  @Get('admin')
  @ResponseMessage('DATA_004')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'service_types')
  @Throttle({ default: { limit: 50, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: '[ADMIN] Get all service types' })
  findAll(
    @Query() query: QueryServiceTypeDto,
    @CurrentUser() user: IUser,
  ) {
    return this.serviceTypesService.findAll(query);
  }

  @Get('admin/:id')
  @ResponseMessage('DATA_004')
  @Serialize(ServiceTypeDetailResponseDto)
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'service_types')
  @Throttle({ default: { limit: 50, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: '[ADMIN] Get service type by ID' })
  @ApiResponse({ type: ServiceTypeDetailResponseDto })
  findOne(@Param('id') id: string) {
    return this.serviceTypesService.findOne(id);
  }

  @Patch('admin/:id')
  @ResponseMessage('DATA_002')
  @Serialize(ServiceTypeDetailResponseDto)
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'service_types')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: '[ADMIN] Update service type' })
  @ApiResponse({ type: ServiceTypeDetailResponseDto })
  async update(
    @Param('id') id: string,
    @Body() updateServiceTypeDto: UpdateServiceTypeDto,
    @CurrentUser() user: IUser,
  ) {
    updateServiceTypeDto.updatedBy = user.id;
    return this.serviceTypesService.update(id, updateServiceTypeDto);
  }

  @Patch('admin/:id/:status')
  @ResponseMessage('DATA_002')
  @Serialize(ServiceTypeDetailResponseDto)
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'service_types')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: '[ADMIN] Update service type status' })
  @ApiResponse({ type: ServiceTypeDetailResponseDto })
  async status(
    @Param('id') id: string,
    @Param('status') status: DefaultStatus,
    @CurrentUser() user: IUser,
  ) {
    return this.serviceTypesService.status(id, status, user.id);
  }

  @Delete('admin/:id')
  @ResponseMessage('DATA_002')
  @Serialize(EmptyResponseDto)
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.DELETE, 'service_types')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: '[ADMIN] Delete service type' })
  @ApiResponse({ type: EmptyResponseDto })
  async delete(
    @Param('id') id: string,
    @CurrentUser() user: IUser,
  ): Promise<{ data: Record<string, never> }> {
    await this.serviceTypesService.status(id, DefaultStatus.DELETED, user.id);
    return { data: {} };
  }


  @Get('user')
  @Public()
  @ResponseMessage('DATA_004')
  @Throttle({ default: { limit: 100, ttl: 60000 } })
  @ApiOperation({ summary: '[USER] Get active service types' })
  findAllForUser(
    @Query() query: QueryServiceTypeDto,
  ) {
    query.status = [DefaultStatus.ACTIVE];
    return this.serviceTypesService.findAll(query);
  }

  @Get('user/:id')
  @Public()
  @ResponseMessage('DATA_004')
  @Serialize(ServiceTypeDetailResponseDto)
  @Throttle({ default: { limit: 100, ttl: 60000 } })
  @ApiOperation({ summary: '[USER] Get service type by ID' })
  @ApiResponse({ type: ServiceTypeDetailResponseDto })
  findOneForUser(@Param('id') id: string) {
    return this.serviceTypesService.findOne(id);
  }

  @Get('pricing')
  @Public()
  @ResponseMessage('DATA_004')
  @Throttle({ default: { limit: 100, ttl: 60000 } })
  @ApiOperation({ summary: '[USER] Get service type pricing for fare calculation' })
  async getPricing() {
    return this.serviceTypesService.findAll({ status: [DefaultStatus.ACTIVE] });
  }
}

