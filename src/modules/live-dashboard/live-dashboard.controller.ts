/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Roles } from '../../core/decorators/roles.decorator';
import { Permissions } from '../../core/decorators/permissions.decorator';
import { PermissionType } from '../../shared/enums/permissions.enum';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import { PermissionsGuard } from '../../core/guards/permissions.guard';
import { UserRoles } from '../../shared/enums/accouts.enum';
import { MESSAGE_CODES } from '../../shared/constants/message-codes';
import { MessageType } from '../../shared/enums/message-type.enum';
import { createSuccessResponse } from '../../shared/utils/response.util';
import { LiveDashboardService } from './live-dashboard.service';

@ApiTags('Live Dashboard')
@Controller('live-dashboard')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class LiveDashboardController {
  constructor(private readonly dashboardService: LiveDashboardService) { }

  @Get('stats')
  @UseGuards(PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'live_dashboard')
  @Throttle({ default: { limit: 60, ttl: 60000 } })
  @ApiOperation({ summary: 'Get live dashboard statistics' })
  async getLiveStats() {
    const stats = await this.dashboardService.getLiveStats();
    return createSuccessResponse(MESSAGE_CODES.DATA_RETRIEVED, MessageType.SUCCESS, stats);
  }

  @Get('wallet-transactions')
  @UseGuards(PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'live_dashboard')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Get recent wallet transactions' })
  async getWalletTransactions(@Query('limit') limit: number = 10) {
    const transactions = await this.dashboardService.getRecentWalletTransactions(limit);
    return createSuccessResponse(MESSAGE_CODES.DATA_RETRIEVED, MessageType.SUCCESS, transactions);
  }

  @Get('driver-status')
  @UseGuards(PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'live_dashboard')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Get recent driver status updates' })
  async getDriverStatus(@Query('limit') limit: number = 10) {
    const statuses = await this.dashboardService.getRecentDriverStatusUpdates(limit);
    return createSuccessResponse(MESSAGE_CODES.DATA_RETRIEVED, MessageType.SUCCESS, statuses);
  }

  @Get('ride-bookings')
  @UseGuards(PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'live_dashboard')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Get recent ride bookings' })
  async getRideBookings(@Query('limit') limit: number = 10) {
    const rides = await this.dashboardService.getRecentRideBookings(limit);
    return createSuccessResponse(MESSAGE_CODES.DATA_RETRIEVED, MessageType.SUCCESS, rides);
  }
}
