/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags, ApiQuery } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ResponseMessage } from '../../core/decorators/response-message.decorator';
import { Roles } from '../../core/decorators/roles.decorator';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import { PermissionsGuard } from '../../core/guards/permissions.guard';
import { Permissions } from '../../core/decorators/permissions.decorator';
import { UserRoles } from '../../shared/enums/accouts.enum';
import { PermissionType } from '../../shared/enums/permissions.enum';
import { DriverAnalyticsService, DriverResponseAnalytics } from './services/driver-analytics.service';

@ApiTags('Driver Analytics')
@Controller('analytics/drivers')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@ApiBearerAuth()
export class DriverAnalyticsController {
  constructor(
    private readonly driverAnalyticsService: DriverAnalyticsService,
  ) {}

  @Get('response-stats')
  @ResponseMessage('DATA_004')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'analytics')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({
    summary: 'Get global driver response statistics',
    description: 'Get average response times and overall statistics across all drivers'
  })
  async getGlobalResponseStats() {
    const stats = await this.driverAnalyticsService.getGlobalResponseTimeStats();
    const optimal = await this.driverAnalyticsService.suggestOptimalTimeout();
    
    return {
      data: {
        ...stats,
        optimalTimeout: optimal
      }
    };
  }

  @Get('high-timeout-drivers')
  @ResponseMessage('DATA_004')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'analytics')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({
    summary: 'Get drivers with high timeout rates',
    description: 'Get list of drivers who frequently timeout on ride requests'
  })
  @ApiQuery({ name: 'minRequests', required: false, description: 'Minimum number of requests (default: 10)' })
  @ApiQuery({ name: 'minTimeoutRate', required: false, description: 'Minimum timeout rate percentage (default: 50)' })
  async getHighTimeoutDrivers(
    @Query('minRequests') minRequests?: string,
    @Query('minTimeoutRate') minTimeoutRate?: string,
  ) {
    const minReq = minRequests ? parseInt(minRequests) : 10;
    const minTimeout = minTimeoutRate ? parseFloat(minTimeoutRate) : 50;
    
    const drivers = await this.driverAnalyticsService.getHighTimeoutDrivers(minReq, minTimeout);
    
    return {
      data: drivers,
      total: drivers.length,
      criteria: {
        minRequests: minReq,
        minTimeoutRate: minTimeout
      }
    };
  }

  @Get('low-acceptance-drivers')
  @ResponseMessage('DATA_004')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'analytics')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({
    summary: 'Get drivers with low acceptance rates',
    description: 'Get list of drivers who frequently decline ride requests'
  })
  @ApiQuery({ name: 'minRequests', required: false, description: 'Minimum number of requests (default: 10)' })
  @ApiQuery({ name: 'maxAcceptanceRate', required: false, description: 'Maximum acceptance rate percentage (default: 30)' })
  async getLowAcceptanceDrivers(
    @Query('minRequests') minRequests?: string,
    @Query('maxAcceptanceRate') maxAcceptanceRate?: string,
  ) {
    const minReq = minRequests ? parseInt(minRequests) : 10;
    const maxAcceptance = maxAcceptanceRate ? parseFloat(maxAcceptanceRate) : 30;
    
    const drivers = await this.driverAnalyticsService.getLowAcceptanceDrivers(minReq, maxAcceptance);
    
    return {
      data: drivers,
      total: drivers.length,
      criteria: {
        minRequests: minReq,
        maxAcceptanceRate: maxAcceptance
      }
    };
  }

  @Get('driver/:driverId')
  @ResponseMessage('DATA_004')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'analytics')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({
    summary: 'Get specific driver analytics',
    description: 'Get detailed response analytics for a specific driver'
  })
  async getDriverAnalytics(@Query('driverId') driverId: string) {
    const analytics = await this.driverAnalyticsService.getDriverAnalytics(driverId);
    
    if (!analytics) {
      return {
        data: null,
        message: 'No analytics data found for this driver'
      };
    }
    
    return {
      data: analytics
    };
  }

  @Get('optimal-timeout')
  @ResponseMessage('DATA_004')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'analytics')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({
    summary: 'Get suggested optimal timeout duration',
    description: 'Get AI-suggested optimal timeout duration based on driver response patterns'
  })
  async getOptimalTimeout() {
    const optimal = await this.driverAnalyticsService.suggestOptimalTimeout();
    
    return {
      data: optimal
    };
  }
}