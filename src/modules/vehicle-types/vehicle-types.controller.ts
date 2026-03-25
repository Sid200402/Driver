/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { Permissions } from '../../core/decorators/permissions.decorator';
import { Roles } from '../../core/decorators/roles.decorator';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../core/guards/permissions.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import { UserRoles } from '../../shared/enums/accouts.enum';
import { PermissionType } from '../../shared/enums/permissions.enum';
import type { IUser } from '../../core/interfaces/user.interface';
import { EmptyResponseDto } from '../../shared/dto/base-response.dto';
import { DefaultStatus } from '../../shared/enums/status.enum';
import { CreateVehicleTypeDto } from './dto/create-vehicle-type.dto';
import { QueryVehicleTypeDto } from './dto/query-vehicle-type.dto';
import { UpdateVehicleTypeDto } from './dto/update-vehicle-type.dto';
import { UpdateVehicleTransmissionsDto } from './dto/update-vehicle-transmissions.dto';
import { VehicleTypeListResponseDto, VehicleTypeResponseDto } from './dto/vehicle-type-response.dto';
import { VehicleType } from './entities/vehicle-type.entity';
import type { IVehicleTypesService } from './interfaces/vehicle-types-service.interface';

@ApiTags('Vehicle Types')
@Controller('vehicle-types')
@ApiBearerAuth()
export class VehicleTypesController {
  constructor(
    @Inject('IVehicleTypesService')
    private readonly vehicleTypesService: IVehicleTypesService,
  ) { }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.CREATE, 'master_data')
  @ApiOperation({ summary: 'Create new vehicle type' })
  @ApiResponse({ type: VehicleTypeResponseDto })
  create(@Body() createVehicleTypeDto: CreateVehicleTypeDto): Promise<VehicleType> {
    return this.vehicleTypesService.create(createVehicleTypeDto);
  }

  @Get('admin')
  @ApiOperation({ summary: 'Get all vehicle types for admin' })
  async findAllAdmin(@Query() query: QueryVehicleTypeDto) {
    const result = await this.vehicleTypesService.findAll(query);
    return { result: result.data, count: result.count };
  }

  @Get('active')
  @Roles(UserRoles.USER, UserRoles.DRIVER, UserRoles.ADMIN)
  @ApiOperation({ summary: 'Get active vehicle types' })
  async findAllActive(@Query() query: QueryVehicleTypeDto) {
    query.status = DefaultStatus.ACTIVE;
    const result = await this.vehicleTypesService.findAll(query);
    return { result: result.data, count: result.count };
  }

  @Get()
  @Roles(UserRoles.USER, UserRoles.DRIVER, UserRoles.ADMIN)
  @ApiOperation({ summary: 'Get all vehicle types' })
  async findAll(@Query() query: QueryVehicleTypeDto) {
    const result = await this.vehicleTypesService.findAll(query);
    return { result: result.data, count: result.count };
  }

  @Get(':id')
  @Roles(UserRoles.USER, UserRoles.DRIVER, UserRoles.ADMIN)
  @ApiOperation({ summary: 'Get vehicle type by ID' })
  @ApiResponse({ type: VehicleTypeResponseDto })
  findOne(@Param('id') id: string): Promise<VehicleType> {
    return this.vehicleTypesService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'master_data')
  @ApiOperation({ summary: 'Update vehicle type' })
  @ApiResponse({ type: EmptyResponseDto })
  async update(
    @Param('id') id: string,
    @Body() updateVehicleTypeDto: UpdateVehicleTypeDto,
  ): Promise<{ data: Record<string, never> }> {
    await this.vehicleTypesService.update(id, updateVehicleTypeDto);
    return { data: {} };
  }

  @Patch(':id/transmissions')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'master_data')
  @ApiOperation({ summary: 'Update vehicle type transmission types' })
  @ApiResponse({ type: EmptyResponseDto })
  async updateTransmissions(
    @Param('id') id: string,
    @Body() dto: UpdateVehicleTransmissionsDto,
  ): Promise<{ data: Record<string, never> }> {
    await this.vehicleTypesService.updateTransmissions(id, dto.transmissionTypeIds);
    return { data: {} };
  }

  @Patch(':id/:status')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'master_data')
  @ApiOperation({ summary: 'Update vehicle type status' })
  @ApiResponse({ type: EmptyResponseDto })
  async status(
    @Param('id') id: string,
    @Param('status') status: DefaultStatus,
    @CurrentUser() user: IUser,
  ): Promise<{ data: Record<string, never> }> {
    await this.vehicleTypesService.status(id, status, user.id);
    return { data: {} };
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.DELETE, 'master_data')
  @ApiOperation({ summary: 'Delete vehicle type' })
  @ApiResponse({ type: EmptyResponseDto })
  async delete(
    @Param('id') id: string,
    @CurrentUser() user: IUser,
  ): Promise<{ data: Record<string, never> }> {
    await this.vehicleTypesService.status(id, DefaultStatus.DELETED, user.id);
    return { data: {} };
  }

}

