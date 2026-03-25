/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Controller, Get, Post, Body, Param, Query, Patch, Put, Delete, HttpCode, HttpStatus, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBearerAuth } from '@nestjs/swagger';
import { Roles } from '../../core/decorators/roles.decorator';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { Permissions } from '../../core/decorators/permissions.decorator';
import { PermissionType } from '../../shared/enums/permissions.enum';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import { PermissionsGuard } from '../../core/guards/permissions.guard';
import { UserRoles } from '../../shared/enums/accouts.enum';
import { ZoneService } from './services/zone.service';
import { CreateZoneDto } from './dto/create-zone.dto';
import { UpdateZoneDto } from './dto/update-zone.dto';
import { QueryZoneDto } from './dto/query-zone.dto';
import { UpdateStatusDto } from './dto/update-status.dto';
import { ZoneResponseDto, ZoneListResponseDto } from './dto/zone-response.dto';
import { Zone } from './entities/zone.entity';

@ApiTags('Admin - Zones')
@Controller('zones')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class ZoneController {
  constructor(private readonly zoneService: ZoneService) { }
  @Post()
  @UseGuards(PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.CREATE, 'zone_management')
  @ApiOperation({ summary: 'Create new zone' })
  @ApiResponse({ status: 201, description: 'Zone created successfully', type: ZoneResponseDto })
  @ApiResponse({ status: 400, description: 'Bad request' })
  async create(@Body() createDto: CreateZoneDto, @CurrentUser('id') userId: string) {
    const data = await this.zoneService.create(createDto, userId);
    return { message: 'Zone created successfully', data };
  }
  @Get('stats')
  @UseGuards(PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'zone_management')
  @ApiOperation({ summary: 'Get dashboard statistics' })
  @ApiResponse({ status: 200, description: 'Dashboard statistics' })
  async getStats() {
    const stats = await this.zoneService.getStats();
    return { data: stats };
  }

  @Get()
  @UseGuards(PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'zone_management')
  @ApiOperation({ summary: 'Get all zones with pagination and filters' })
  @ApiResponse({ status: 200, description: 'List of zones', type: ZoneListResponseDto })
  async findAll(@Query() query: QueryZoneDto) {
    const [data, total] = await this.zoneService.findAll(query);
    return { data, total };
  }

  @Get(':id')
  @UseGuards(PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'zone_management')
  @ApiOperation({ summary: 'Get zone by ID' })
  @ApiParam({ name: 'id', description: 'Zone ID' })
  @ApiResponse({ status: 200, description: 'Zone details', type: ZoneResponseDto })
  @ApiResponse({ status: 404, description: 'Zone not found' })
  async findOne(@Param('id') id: string) {
    const data = await this.zoneService.findById(id);
    return { data };
  }

  @Put(':id')
  @UseGuards(PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'zone_management')
  @ApiOperation({ summary: 'Update zone' })
  @ApiParam({ name: 'id', description: 'Zone ID' })
  @ApiResponse({ status: 200, description: 'Zone updated successfully', type: ZoneResponseDto })
  @ApiResponse({ status: 404, description: 'Zone not found' })
  async update(@Param('id') id: string, @Body() updateDto: UpdateZoneDto, @CurrentUser('id') userId: string) {
    const data = await this.zoneService.update(id, updateDto, userId);
    return { message: 'Zone updated successfully', data };
  }

  @Patch(':id/status')
  @UseGuards(PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'zone_management')
  @ApiOperation({ summary: 'Update zone status' })
  @ApiParam({ name: 'id', description: 'Zone ID' })
  @ApiResponse({ status: 200, description: 'Zone status updated', type: ZoneResponseDto })
  @ApiResponse({ status: 404, description: 'Zone not found' })
  async updateStatus(@Param('id') id: string, @Body() updateStatusDto: UpdateStatusDto, @CurrentUser('id') userId: string) {
    const data = await this.zoneService.updateStatus(id, updateStatusDto.status, userId);
    return { message: 'Zone status updated successfully', data };
  }

  @Delete(':id')
  @UseGuards(PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.DELETE, 'zone_management')
  @ApiOperation({ summary: 'Delete zone (soft delete by default)' })
  @ApiParam({ name: 'id', description: 'Zone ID' })
  @ApiResponse({ status: 204, description: 'Zone deleted successfully' })
  @ApiResponse({ status: 404, description: 'Zone not found' })
  @HttpCode(HttpStatus.OK)
  async delete(@Param('id') id: string, @Query('hard') hard?: string) {
    await this.zoneService.delete(id, hard === 'true');
    return { message: 'Zone deleted successfully' };
  }
}

