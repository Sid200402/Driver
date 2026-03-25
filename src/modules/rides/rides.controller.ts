/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Body, Controller, Post, Param, Patch, UseGuards, Get, Query, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { FastifyReply } from 'fastify';
import { ResponseMessage } from '../../core/decorators/response-message.decorator';
import { Roles } from '../../core/decorators/roles.decorator';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import { UserRoles } from '../../shared/enums/accouts.enum';
import type { IUser } from '../../core/interfaces/user.interface';
import { RidesService } from './rides.service';
import { RideBookingService } from './services/ride-booking.service';
import { RideAcceptanceService } from './services/ride-acceptance.service';
import { RideArrivalService } from './services/ride-arrival.service';
import { RideStartService } from './services/ride-start.service';
import { RideCompletionService } from './services/ride-completion.service';
import { SafetyCheckService } from './services/safety-check.service';
import { RideReportService } from './services/ride-report.service';
import { RideCancellationService } from './services/ride-cancellation.service';
import { EstimateFareDto } from './dto/estimate-fare.dto';
import { BookRideDto } from './dto/book-ride.dto';
import { StartRideDto } from './dto/start-ride.dto';
import { CancelRideDto } from './dto/cancel-ride.dto';
import { CompleteRideDto } from './dto/complete-ride.dto';
import { RideHistoryQueryDto } from './dto/ride-history-query.dto';
import { AdminRideQueryDto } from './dto/admin-ride-query.dto';
import { SendSafetyCheckDto, ReplySafetyCheckDto } from './dto/safety-check.dto';
import { GenerateRideReportDto } from './dto/generate-ride-report.dto';

import { PermissionsGuard } from '../../core/guards/permissions.guard';
import { Permissions } from '../../core/decorators/permissions.decorator';
import { PermissionType } from '../../shared/enums/permissions.enum';

@ApiTags('Rides')
@Controller('rides')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class RidesController {
  constructor(
    private readonly ridesService: RidesService,
    private readonly rideBookingService: RideBookingService,
    private readonly rideAcceptanceService: RideAcceptanceService,
    private readonly rideArrivalService: RideArrivalService,
    private readonly rideStartService: RideStartService,
    private readonly rideCompletionService: RideCompletionService,
    private readonly safetyCheckService: SafetyCheckService,
    private readonly rideReportService: RideReportService,
    private readonly rideCancellationService: RideCancellationService,
  ) { }

  @Post('estimate-fare')
  @ResponseMessage('DATA_004')
  @Roles(UserRoles.USER)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({
    summary: 'Estimate ride fare before booking',
    description: 'Calculate fare based on hours/days, vehicle type, transmission, and time of day. Hours > 12 automatically convert to days.'
  })
  async estimateFare(@Body() dto: EstimateFareDto) {
    const estimate = await this.ridesService.estimateFare(dto);
    return { data: estimate };
  }

  @Post('book')
  @ResponseMessage('DATA_001')
  @Roles(UserRoles.USER)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({
    summary: 'Book a ride',
    description: 'Book a ride with estimated fare. Generates OTP for ride start verification.'
  })
  async bookRide(
    @Body() dto: BookRideDto,
    @CurrentUser() user: IUser,
  ) {
    const ride = await this.rideBookingService.bookRide(user.id, dto);
    return { data: ride };
  }

  @Post(':id/accept')
  @ResponseMessage('DATA_002')
  @Roles(UserRoles.DRIVER)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({
    summary: 'Accept a ride request',
    description: 'Driver accepts ride. Commission is deducted from driver wallet immediately.'
  })
  async acceptRide(
    @Param('id') rideId: string,
    @CurrentUser() user: IUser,
  ) {
    const ride = await this.rideAcceptanceService.acceptRide(user.id, rideId);
    return { data: ride };
  }

  @Post(':id/decline')
  @ResponseMessage('DATA_002')
  @Roles(UserRoles.DRIVER)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({
    summary: 'Decline a ride request',
    description: 'Driver declines ride. Driver will not receive this ride again.'
  })
  async declineRide(
    @Param('id') rideId: string,
    @CurrentUser() user: IUser,
  ) {
    await this.ridesService.declineRide(rideId, user.id);
    return { data: { message: 'Ride declined successfully' } };
  }

  @Post(':id/retry')
  @ResponseMessage('DATA_002')
  @Roles(UserRoles.USER)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({
    summary: 'Retry finding drivers for ride',
    description: 'Manually retry finding drivers for a ride that has no driver yet.'
  })
  async retryRide(
    @Param('id') rideId: string,
    @CurrentUser() user: IUser,
  ) {
    const ride = await this.ridesService.retryRide(rideId, user.id);
    return { data: ride };
  }

  @Patch(':id/arrived')
  @ResponseMessage('DATA_002')
  @Roles(UserRoles.DRIVER)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({
    summary: 'Mark driver arrived at pickup location',
    description: 'Driver marks arrival at pickup location. Ride status changes to DRIVER_ARRIVED.'
  })
  async markArrived(
    @Param('id') rideId: string,
    @CurrentUser() user: IUser,
  ) {
    const ride = await this.rideArrivalService.markDriverArrived(rideId, user.id);
    return { data: ride };
  }

  @Post(':id/start')
  @ResponseMessage('DATA_002')
  @Roles(UserRoles.DRIVER)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({
    summary: 'Start ride with OTP verification',
    description: 'Driver starts ride by verifying OTP provided by user. Ride status changes to IN_PROGRESS.'
  })
  async startRide(
    @Param('id') rideId: string,
    @Body() dto: StartRideDto,
    @CurrentUser() user: IUser,
  ) {
    const ride = await this.rideStartService.startRide(rideId, user.id);
    return { data: ride };
  }

  @Patch(':id/complete')
  @ResponseMessage('DATA_002')
  @Roles(UserRoles.DRIVER)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({
    summary: 'Complete ride',
    description: 'Driver completes ride after checking key, parse, and parked. User is charged estimated fare.'
  })
  async completeRide(
    @Param('id') rideId: string,
    @Body() dto: CompleteRideDto,
    @CurrentUser() user: IUser,
  ) {
    const ride = await this.rideCompletionService.completeRide(rideId, user.id, dto);
    return { data: ride };
  }

  @Patch(':id/cancel')
  @ResponseMessage('DATA_002')
  @Roles(UserRoles.USER, UserRoles.DRIVER)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({
    summary: 'Cancel ride with automatic notification cleanup',
    description: 'User or driver can cancel ride. Ride status changes to CANCELLED and all related notifications are automatically destroyed.'
  })
  async cancelRide(
    @Param('id') rideId: string,
    @Body() dto: CancelRideDto,
    @CurrentUser() user: IUser,
  ) {
    const ride = await this.rideCancellationService.cancelRide(rideId, user.id, dto.cancellationReason);
    return { data: ride };
  }

  @Patch('admin/:id/cancel')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionType.UPDATE, 'rides')
  @ResponseMessage('DATA_002')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({
    summary: 'Admin: Cancel ride with refund',
    description: 'Admin cancels ride. If driver assigned and commission deducted, it will be refunded automatically.'
  })
  async adminCancelRide(
    @Param('id') rideId: string,
    @Body() dto: CancelRideDto,
    @CurrentUser() user: IUser,
  ) {
    const ride = await this.ridesService.adminCancelRide(rideId, user.id, dto);
    return { data: ride };
  }

  @Get('my-ride')
  @ResponseMessage('DATA_004')
  @Roles(UserRoles.USER, UserRoles.DRIVER)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({
    summary: 'Get current active ride',
    description: 'Get user or driver current active ride. Role is fetched from account table. Pass optional status query param to filter by specific status.'
  })
  async getMyRide(@CurrentUser() user: IUser, @Query('status') status?: string) {
    const ride = await this.ridesService.getMyRide(user.id, undefined, status);
    return {
      data: ride,
    };
  }

  @Get('my-rides')
  @ResponseMessage('DATA_004')
  @Roles(UserRoles.USER, UserRoles.DRIVER)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({
    summary: 'Get all rides',
    description: 'Get all rides for user or driver with filters (status, date range, search). Role is fetched from account table.'
  })
  async getMyRides(
    @CurrentUser() user: IUser,
    @Query() query: RideHistoryQueryDto,
  ) {
    const result = await this.ridesService.getMyRides(user.id, undefined, query);
    return { data: result.rides, total: result.total };
  }

  @Get('admin/all')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionType.READ, 'rides')
  @ResponseMessage('DATA_004')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 50, ttl: 60000 } })
  @ApiOperation({
    summary: 'Admin: Get all rides with filters',
    description: 'Get all rides with comprehensive filters: status, user, driver, service, date range, fare range, search.'
  })
  async getAllRides(@Query() query: AdminRideQueryDto) {
    const result = await this.ridesService.getAllRidesAdmin(query);
    return { data: result.rides, total: result.total };
  }

  @Get('admin/user/:userId/rides')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionType.READ, 'rides')
  @ResponseMessage('DATA_004')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 50, ttl: 60000 } })
  @ApiOperation({
    summary: 'Admin: Get specific user ride history',
    description: 'Get all rides for a specific user with filters (status, date range, search).'
  })
  async getUserRideHistory(
    @Param('userId') userId: string,
    @Query() query: RideHistoryQueryDto,
  ) {
    const result = await this.ridesService.getMyRides(userId, UserRoles.USER, query);
    return { data: result.rides, total: result.total };
  }

  @Get('admin/driver/:driverId/rides')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionType.READ, 'rides')
  @ResponseMessage('DATA_004')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 50, ttl: 60000 } })
  @ApiOperation({
    summary: 'Admin: Get specific driver ride history',
    description: 'Get all rides for a specific driver with filters (status, date range, search).'
  })
  async getDriverRideHistory(
    @Param('driverId') driverId: string,
    @Query() query: RideHistoryQueryDto,
  ) {
    const result = await this.ridesService.getMyRides(driverId, UserRoles.DRIVER, query);
    return { data: result.rides, total: result.total };
  }

  @Get('admin/stats')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionType.READ, 'rides')
  @ResponseMessage('DATA_004')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({
    summary: 'Admin: Get ride statistics',
    description: 'Get total, completed, ongoing, pending, and cancelled rides count.'
  })
  async getRideStats() {
    const stats = await this.ridesService.getRideStats();
    return { data: stats };
  }

  @Get('driver/stats')
  @ResponseMessage('DATA_004')
  @Roles(UserRoles.DRIVER)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({
    summary: 'Driver: Get ride statistics',
    description: 'Get today bookings, upcoming bookings, and total rides count for driver.'
  })
  async getDriverStats(@CurrentUser() user: IUser) {
    const stats = await this.ridesService.getDriverStats(user.id);
    return { data: stats };
  }

  @Get('ride/:id')
  @ResponseMessage('DATA_004')
  @Roles(UserRoles.USER, UserRoles.DRIVER, UserRoles.ADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({
    summary: 'Get ride details by ID',
    description: 'Get ride details by ID with same response structure as my-ride'
  })
  async getRideById(
    @Param('id') rideId: string,
    @CurrentUser() user: IUser,
  ) {
    const ride = await this.ridesService.getRideById(rideId, user.id);
    return { data: ride };
  }

  @Post('safety-check/send')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionType.CREATE, 'rides')
  @ResponseMessage('DATA_001')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({
    summary: 'Admin: Send safety check to user during ride',
    description: 'Send custom safety notification (like "Are you safe?") to user during active ride. User can reply via app.'
  })
  async sendSafetyCheck(
    @Body() dto: SendSafetyCheckDto,
    @CurrentUser() user: IUser,
  ) {
    const safetyCheck = await this.safetyCheckService.sendSafetyCheck(dto, user.id);
    return { data: safetyCheck };
  }

  @Post('safety-check/:id/reply')
  @ResponseMessage('DATA_002')
  @Roles(UserRoles.USER)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({
    summary: 'User: Reply to safety check',
    description: 'User replies to safety check notification sent by admin/staff'
  })
  async replySafetyCheck(
    @Param('id') safetyCheckId: string,
    @Body() dto: ReplySafetyCheckDto,
    @CurrentUser() user: IUser,
  ) {
    const safetyCheck = await this.safetyCheckService.replySafetyCheck(safetyCheckId, dto, user.id);
    return { data: safetyCheck };
  }

  @Get('safety-check/ride/:rideId')
  @ResponseMessage('DATA_004')
  @Roles(UserRoles.ADMIN, UserRoles.STAFF, UserRoles.USER)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({
    summary: 'Get all safety checks for a ride',
    description: 'Get all safety check messages and replies for a specific ride'
  })
  async getSafetyChecks(@Param('rideId') rideId: string) {
    const checks = await this.safetyCheckService.getSafetyChecks(rideId);
    return { data: checks };
  }

  @Post('admin/reports/generate')
  @Roles(UserRoles.ADMIN, UserRoles.STAFF, UserRoles.SUBADMIN)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({
    summary: 'Admin: Generate rides report (Excel/PDF)',
    description: 'Generate comprehensive rides report with filters. Export as Excel or PDF with company branding and user info.'
  })
  async generateRideReport(
    @Body() dto: GenerateRideReportDto,
    @CurrentUser() user: IUser,
    @Res() res: FastifyReply,
  ) {
    const reportBuffer = await this.rideReportService.generateRideReport(
      dto,
      user.id,
      user.role
    );

    // Set response headers based on format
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
}
