/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Controller, Get, Post, Body, Param, Query, Patch, Put, Delete, HttpCode, HttpStatus, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam, ApiBearerAuth } from '@nestjs/swagger';
import { Roles } from '../../core/decorators/roles.decorator';
import { Permissions } from '../../core/decorators/permissions.decorator';
import { PermissionType } from '../../shared/enums/permissions.enum';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import { PermissionsGuard } from '../../core/guards/permissions.guard';
import { UserRoles } from '../../shared/enums/accouts.enum';
import { SurgePricingService } from './surge-pricing.service';
import { CreateSurgePricingDto } from './dto/create-surge-pricing.dto';
import { UpdateSurgePricingDto } from './dto/update-surge-pricing.dto';
import { QuerySurgePricingDto } from './dto/query-surge-pricing.dto';
import { BulkUpdateStatusDto, BulkDeleteDto } from './dto/bulk-operations.dto';
import { SurgePricingResponseDto, SurgePricingListResponseDto } from './dto/surge-pricing-response.dto';
import { SurgePricing } from './entities/surge-pricing.entity';

@ApiTags('Admin - Surge Pricing')
@Controller('admin/surge-pricing')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class SurgePricingController {
  constructor(private readonly surgePricingService: SurgePricingService) { }

  @Post()
  @UseGuards(PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.CREATE, 'surge_pricing')
  @ApiOperation({ summary: 'Create new surge pricing rule' })
  @ApiResponse({ status: 201, description: 'Surge pricing created successfully', type: SurgePricingResponseDto })
  @ApiResponse({ status: 400, description: 'Bad request' })
  async create(@Body() createDto: CreateSurgePricingDto): Promise<SurgePricing> {
    return this.surgePricingService.create(createDto);
  }

  @Get()
  @UseGuards(PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'surge_pricing')
  @ApiOperation({ summary: 'Get all surge pricing rules with pagination and filters' })
  @ApiResponse({ status: 200, description: 'List of surge pricing rules', type: SurgePricingListResponseDto })
  async findAll(@Query() query: QuerySurgePricingDto) {
    const [data, total] = await this.surgePricingService.findAll(query);
    return { data, total };
  }

  @Get(':id')
  @UseGuards(PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'surge_pricing')
  @ApiOperation({ summary: 'Get surge pricing rule by ID' })
  @ApiParam({ name: 'id', description: 'Surge pricing ID' })
  @ApiResponse({ status: 200, description: 'Surge pricing details', type: SurgePricingResponseDto })
  @ApiResponse({ status: 404, description: 'Surge pricing not found' })
  async findOne(@Param('id') id: string): Promise<SurgePricing> {
    return this.surgePricingService.findById(id);
  }

  @Put(':id')
  @UseGuards(PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'surge_pricing')
  @ApiOperation({ summary: 'Update surge pricing rule' })
  @ApiParam({ name: 'id', description: 'Surge pricing ID' })
  @ApiResponse({ status: 200, description: 'Surge pricing updated successfully', type: SurgePricingResponseDto })
  @ApiResponse({ status: 404, description: 'Surge pricing not found' })
  async update(@Param('id') id: string, @Body() updateDto: UpdateSurgePricingDto): Promise<SurgePricing> {
    return this.surgePricingService.update(id, updateDto);
  }

  @Delete(':id')
  @UseGuards(PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.DELETE, 'surge_pricing')
  @ApiOperation({ summary: 'Soft delete surge pricing rule' })
  @ApiParam({ name: 'id', description: 'Surge pricing ID' })
  @ApiResponse({ status: 204, description: 'Surge pricing soft deleted successfully' })
  @ApiResponse({ status: 404, description: 'Surge pricing not found' })
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(@Param('id') id: string): Promise<void> {
    return this.surgePricingService.delete(id);
  }

  @Delete(':id/hard')
  @UseGuards(PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.DELETE, 'surge_pricing')
  @ApiOperation({ summary: 'Hard delete surge pricing rule (permanent)' })
  @ApiParam({ name: 'id', description: 'Surge pricing ID' })
  @ApiResponse({ status: 204, description: 'Surge pricing permanently deleted' })
  @ApiResponse({ status: 404, description: 'Surge pricing not found' })
  @HttpCode(HttpStatus.NO_CONTENT)
  async hardDelete(@Param('id') id: string): Promise<void> {
    return this.surgePricingService.hardDelete(id);
  }

  @Patch(':id/activate')
  @UseGuards(PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'surge_pricing')
  @ApiOperation({ summary: 'Activate surge pricing rule' })
  @ApiParam({ name: 'id', description: 'Surge pricing ID' })
  @ApiResponse({ status: 200, description: 'Surge pricing activated', type: SurgePricingResponseDto })
  @ApiResponse({ status: 404, description: 'Surge pricing not found' })
  async activate(@Param('id') id: string): Promise<SurgePricing> {
    return this.surgePricingService.activate(id);
  }

  @Patch(':id/deactivate')
  @UseGuards(PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'surge_pricing')
  @ApiOperation({ summary: 'Deactivate surge pricing rule' })
  @ApiParam({ name: 'id', description: 'Surge pricing ID' })
  @ApiResponse({ status: 200, description: 'Surge pricing deactivated', type: SurgePricingResponseDto })
  @ApiResponse({ status: 404, description: 'Surge pricing not found' })
  async deactivate(@Param('id') id: string): Promise<SurgePricing> {
    return this.surgePricingService.deactivate(id);
  }

  @Patch('bulk/status')
  @UseGuards(PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'surge_pricing')
  @ApiOperation({ summary: 'Bulk update status of multiple surge pricing rules' })
  @ApiResponse({ status: 200, description: 'Bulk status update completed' })
  @ApiResponse({ status: 400, description: 'Some records not found' })
  @HttpCode(HttpStatus.OK)
  async bulkUpdateStatus(@Body() bulkUpdateDto: BulkUpdateStatusDto): Promise<{ message: string }> {
    await this.surgePricingService.bulkUpdateStatus(bulkUpdateDto);
    return { message: 'Bulk status update completed successfully' };
  }

  @Delete('bulk')
  @UseGuards(PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.DELETE, 'surge_pricing')
  @ApiOperation({ summary: 'Bulk soft delete multiple surge pricing rules' })
  @ApiResponse({ status: 200, description: 'Bulk delete completed' })
  @ApiResponse({ status: 400, description: 'Some records not found' })
  @HttpCode(HttpStatus.OK)
  async bulkDelete(@Body() bulkDeleteDto: BulkDeleteDto): Promise<{ message: string }> {
    await this.surgePricingService.bulkDelete(bulkDeleteDto);
    return { message: 'Bulk delete completed successfully' };
  }

  // Public APIs for application use
  @Get('active/:location')
  @ApiOperation({ summary: 'Get active surge pricing for location' })
  @ApiParam({ name: 'location', description: 'Location name' })
  @ApiResponse({ status: 200, description: 'Active surge pricing for location', type: SurgePricingResponseDto })
  @ApiResponse({ status: 404, description: 'No active surge pricing found' })
  async getActiveSurge(@Param('location') location: string): Promise<SurgePricing | null> {
    return this.surgePricingService.getActiveSurgeByLocation(location);
  }

  @Post('calculate')
  @ApiOperation({ summary: 'Calculate surge price for location' })
  @ApiResponse({ status: 200, description: 'Calculated surge price' })
  async calculatePrice(@Body() body: { basePrice: number; location: string }): Promise<{ surgePrice: number; multiplier?: number }> {
    const surgePrice = await this.surgePricingService.calculateSurgePrice(body.basePrice, body.location);
    const activeSurge = await this.surgePricingService.getActiveSurgeByLocation(body.location);
    return {
      surgePrice,
      multiplier: activeSurge?.multiplier
    };
  }
}

