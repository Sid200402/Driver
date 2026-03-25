/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Controller, Post, Body, UseGuards, Res, Get, Query } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { FastifyReply } from 'fastify';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { Roles } from '../../core/decorators/roles.decorator';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import { PermissionsGuard } from '../../core/guards/permissions.guard';
import { Permissions } from '../../core/decorators/permissions.decorator';
import { PermissionType } from '../../shared/enums/permissions.enum';
import { UserRoles } from '../../shared/enums/accouts.enum';
import type { IUser } from '../../core/interfaces/user.interface';
import { ReportsService } from './services/reports.service';
import { GenerateRideReportDto } from '../rides/dto/generate-ride-report.dto';
import { GenerateWalletReportDto } from '../wallet/dto/generate-wallet-report.dto';
import type {
  UserReportFilters,
  DriverReportFilters,
  RevenueReportFilters,
  TaxReportFilters,
  RechargeReportFilters
} from './interfaces/report-types.interface';

@ApiTags('Reports')
@Controller('reports')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@ApiBearerAuth()
export class ReportsController {
  constructor(private readonly reportsService: ReportsService) {}

  @Post('rides')
  @Permissions(PermissionType.READ, 'reports')
  @Roles(UserRoles.ADMIN, UserRoles.STAFF, UserRoles.SUBADMIN)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({
    summary: 'Generate rides report',
    description: 'Generate comprehensive rides report with filters. Export as Excel or PDF.'
  })
  async generateRideReport(
    @Body() dto: GenerateRideReportDto,
    @CurrentUser() user: IUser,
    @Res() res: FastifyReply,
  ) {
    const reportBuffer = await this.reportsService.generateRideReport(
      dto,
      user.id,
      user.role
    );

    const timestamp = new Date().toISOString().split('T')[0];
    const filename = `rides-report-${timestamp}`;
    
    if (dto.exportFormat === 'excel') {
      res.header('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.header('Content-Disposition', `attachment; filename="${filename}.xlsx"`);
    } else {
      res.header('Content-Type', 'application/pdf');
      res.header('Content-Disposition', `attachment; filename="${filename}.pdf"`);
    }

    res.header('Content-Length', reportBuffer.length.toString());
    return res.send(reportBuffer);
  }

  @Post('wallet')
  @Permissions(PermissionType.READ, 'reports')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({
    summary: 'Generate wallet transactions report',
    description: 'Generate comprehensive wallet transactions report with filters. Export as Excel or PDF.'
  })
  async generateWalletReport(
    @Body() dto: GenerateWalletReportDto,
    @CurrentUser() user: IUser,
    @Res() res: FastifyReply
  ) {
    const reportBuffer = await this.reportsService.generateWalletReport(
      dto,
      user.id,
      user.role
    );

    const timestamp = new Date().toISOString().split('T')[0];
    const filename = `wallet-report-${timestamp}`;
    
    const contentType = dto.exportFormat === 'excel' 
      ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      : 'application/pdf';

    res.header('Content-Type', contentType);
    res.header('Content-Disposition', `attachment; filename="${filename}.${dto.exportFormat}"`);
    res.header('Content-Length', reportBuffer.length.toString());
    
    return res.send(reportBuffer);
  }

  @Get('users')
  @Permissions(PermissionType.READ, 'reports')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({ summary: 'Generate user report' })
  async generateUserReport(
    @CurrentUser() user: IUser,
    @Query() filters: UserReportFilters,
    @Query('format') format: 'excel' | 'pdf' = 'excel',
    @Res() res: FastifyReply
  ) {
    const reportBuffer = await this.reportsService.generateUserReport(
      filters,
      user.id,
      user.role,
      format
    );

    const timestamp = new Date().toISOString().split('T')[0];
    const contentType = format === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    const filename = `user-report-${timestamp}.${format === 'pdf' ? 'pdf' : 'xlsx'}`;

    res.header('Content-Type', contentType);
    res.header('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(reportBuffer);
  }

  @Get('drivers')
  @Permissions(PermissionType.READ, 'reports')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({ summary: 'Generate driver report' })
  async generateDriverReport(
    @CurrentUser() user: IUser,
    @Query() filters: DriverReportFilters,
    @Query('format') format: 'excel' | 'pdf' = 'excel',
    @Res() res: FastifyReply
  ) {
    const reportBuffer = await this.reportsService.generateDriverReport(
      filters,
      user.id,
      user.role,
      format
    );

    const timestamp = new Date().toISOString().split('T')[0];
    const contentType = format === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    const filename = `driver-report-${timestamp}.${format === 'pdf' ? 'pdf' : 'xlsx'}`;

    res.header('Content-Type', contentType);
    res.header('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(reportBuffer);
  }

  @Get('revenue')
  @Permissions(PermissionType.READ, 'reports')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({ summary: 'Generate revenue report' })
  async generateRevenueReport(
    @CurrentUser() user: IUser,
    @Query() filters: RevenueReportFilters,
    @Query('format') format: 'excel' | 'pdf' = 'excel',
    @Res() res: FastifyReply
  ) {
    const reportBuffer = await this.reportsService.generateRevenueReport(
      filters,
      user.id,
      user.role,
      format
    );

    const timestamp = new Date().toISOString().split('T')[0];
    const contentType = format === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    const filename = `revenue-report-${timestamp}.${format === 'pdf' ? 'pdf' : 'xlsx'}`;

    res.header('Content-Type', contentType);
    res.header('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(reportBuffer);
  }

  @Get('tax')
  @Permissions(PermissionType.READ, 'reports')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({ summary: 'Generate tax report' })
  async generateTaxReport(
    @CurrentUser() user: IUser,
    @Query() filters: TaxReportFilters,
    @Query('format') format: 'excel' | 'pdf' = 'excel',
    @Res() res: FastifyReply
  ) {
    const reportBuffer = await this.reportsService.generateTaxReport(
      filters,
      user.id,
      user.role,
      format
    );

    const timestamp = new Date().toISOString().split('T')[0];
    const contentType = format === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    const filename = `tax-report-${timestamp}.${format === 'pdf' ? 'pdf' : 'xlsx'}`;

    res.header('Content-Type', contentType);
    res.header('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(reportBuffer);
  }

  @Get('recharge')
  @Permissions(PermissionType.READ, 'reports')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({ summary: 'Generate recharge report' })
  async generateRechargeReport(
    @CurrentUser() user: IUser,
    @Query() filters: RechargeReportFilters,
    @Query('format') format: 'excel' | 'pdf' = 'excel',
    @Res() res: FastifyReply
  ) {
    const reportBuffer = await this.reportsService.generateRechargeReport(
      filters,
      user.id,
      user.role,
      format
    );

    const timestamp = new Date().toISOString().split('T')[0];
    const contentType = format === 'pdf' ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    const filename = `recharge-report-${timestamp}.${format === 'pdf' ? 'pdf' : 'xlsx'}`;

    res.header('Content-Type', contentType);
    res.header('Content-Disposition', `attachment; filename="${filename}"`);
    return res.send(reportBuffer);
  }

  @Get('dashboard')
  @Permissions(PermissionType.READ, 'reports')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @ApiOperation({ summary: 'Get dashboard data for visual representation' })
  async getDashboardData(
    @CurrentUser() user: IUser,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string
  ) {
    return {
      success: true,
      data: {
        message: 'Dashboard data prepared. Use specific report endpoints for detailed data.',
        availableReports: [
          'rides', 'wallet', 'users', 'drivers', 'revenue', 'tax', 'recharge'
        ],
        filters: { startDate, endDate },
        visualData: {
          totalReports: 7,
          supportedFormats: ['excel', 'pdf'],
          permissions: 'READ on reports resource required'
        }
      }
    };
  }

  @Get('visual/rides')
  @Permissions(PermissionType.READ, 'reports')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @ApiOperation({ summary: 'Get ride chart data for visualization' })
  async getRideChartData(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string
  ) {
    return await this.reportsService.getRideChartData(startDate, endDate);
  }

  @Get('visual/wallet')
  @Permissions(PermissionType.READ, 'reports')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @ApiOperation({ summary: 'Get wallet chart data for visualization' })
  async getWalletChartData(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string
  ) {
    return await this.reportsService.getWalletChartData(startDate, endDate);
  }

  @Get('visual/revenue')
  @Permissions(PermissionType.READ, 'reports')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @ApiOperation({ summary: 'Get revenue chart data for visualization' })
  async getRevenueChartData(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string
  ) {
    return await this.reportsService.getRevenueChartData(startDate, endDate);
  }

  @Get('visual/stats')
  @Permissions(PermissionType.READ, 'reports')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @ApiOperation({ summary: 'Get dashboard statistics' })
  async getDashboardStats(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string
  ) {
    return await this.reportsService.getDashboardStats(startDate, endDate);
  }

  @Get('visual/trends/:year')
  @Permissions(PermissionType.READ, 'reports')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @ApiOperation({ summary: 'Get monthly trends for a specific year' })
  async getMonthlyTrends(
    @Query('year') year: number
  ) {
    return await this.reportsService.getMonthlyTrends(year);
  }
}