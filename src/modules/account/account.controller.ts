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
  Param,
  Patch,
  Post,
  Query,
  Res,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { ResponseMessage } from '../../core/decorators/response-message.decorator';
import { Roles } from '../../core/decorators/roles.decorator';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import { Serialize } from '../../core/interceptors/serialize.interceptor';
import type { IUser } from '../../core/interfaces/user.interface';
import { EmptyResponseDto } from '../../shared/dto/base-response.dto';
import { UserRoles } from '../../shared/enums/accouts.enum';
import { MESSAGE_CODES } from '../../shared/constants/message-codes';
import { MessageType } from '../../shared/enums/message-type.enum';
import { createSuccessResponse } from '../../shared/utils/response.util';
import { FileDownloadInterceptor } from '../../core/interceptors/file-download.interceptor';
import { AccountService } from './account.service';
import { AccountQueryDto } from './dto/account-query.dto';
import { UpdateAccountDto, UpdateAccountByUserDto, UpdateAccountStatusDto } from './dto/account-update.dto';
import { UpdateUserStatusDto, UpdateDriverActiveStatusDto, UpdateUserDetailsDto, UpdateDriverDetailsDto, UpdateDriverProfileDto } from './dto/user-driver-update.dto';
import { UpdateDriverServicesDto } from './dto/update-driver-services.dto';
import { SuspendAccountDto, ActivateAccountDto, DeleteAccountDto } from './dto/suspend-activate.dto';
import { UpdateUserLocationDto } from './dto/update-user-location.dto';
import { NearbyLocationDto } from './dto/nearby-location.dto';

import { CreateUserDto, CreateUserResponseDto } from './dto/create-user.dto';
import { CreateStaffDto, CreateStaffResponseDto } from './dto/create-staff.dto';
import { CreateSubadminDto, CreateSubadminResponseDto } from './dto/create-subadmin.dto';
import { UpdateUserSegmentDto } from './dto/update-user-segment.dto';
import { UpdateAdminProfileDto, UpdatePasswordDto } from './dto/update-admin-profile.dto';
import { IdCardBothSidesResult } from '../../shared/utils/id-card.util';
import { CreateDriverDto } from './dto/CreateDriver.dto';
import { DetailedAccountResponseDto, DriversCountResponseDto, UserByIdResponseDto, UsersCountResponseDto } from './dto/response.dto';
import { UserListResponseDto } from '../user-details/dto/user-detail-response.dto';
import { DriverListResponseDto, DriverByIdResponseDto } from '../drivers/dto/driver-response.dto';

import { HardDeleteAccountDto } from './dto/hard-delete.dto';
import { PermissionsGuard } from '../../core/guards/permissions.guard';
import { Permissions } from '../../core/decorators/permissions.decorator';
import { PermissionType } from '../../shared/enums/permissions.enum';

@ApiTags('Accounts')
@Controller('accounts')
@ApiBearerAuth()
export class AccountController {
  constructor(
    private readonly accountService: AccountService,
  ) { }

  @Post('admin')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN)
  @Permissions(PermissionType.CREATE, 'staff')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Create new admin account with all permissions (saves to staff table)' })
  @ApiResponse({ type: CreateSubadminResponseDto })
  async createAdmin(
    @Body() dto: CreateSubadminDto,
    @CurrentUser() user: IUser,
  ) {
    dto.createdBy = user.id;
    const result = await this.accountService.createAdmin(dto);
    return createSuccessResponse(MESSAGE_CODES.DATA_CREATED, MessageType.SUCCESS, result);
  }

  @Post('subadmin')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN)
  @Permissions(PermissionType.CREATE, 'staff')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Create new subadmin account with all permissions' })
  @ApiResponse({ type: CreateSubadminResponseDto })
  async createSubadmin(
    @Body() dto: CreateSubadminDto,
    @CurrentUser() user: IUser,
  ) {
    dto.createdBy = user.id;
    const result = await this.accountService.createSubadmin(dto);
    return createSuccessResponse(MESSAGE_CODES.DATA_CREATED, MessageType.SUCCESS, result);
  }

  @Get('staff')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'staff')
  @Throttle({ default: { limit: 50, ttl: 60000 } })
  @ApiOperation({ summary: 'Get team members based on role: Admin gets all, Subadmin gets subadmins+staff, Staff gets staff only' })
  async getTeamMembers(
    @Query() query: AccountQueryDto,
    @CurrentUser() user: IUser,
  ) {
    const result = await this.accountService.getTeamMembers(user.id, query);
    return createSuccessResponse(MESSAGE_CODES.DATA_RETRIEVED, MessageType.SUCCESS, result);
  }

  @Post('staff')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN)
  @Permissions(PermissionType.CREATE, 'staff')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Create new staff account' })
  @ApiResponse({ type: CreateStaffResponseDto })
  async createStaff(
    @Body() createStaffDto: CreateStaffDto,
    @CurrentUser() user: IUser,
  ) {
    createStaffDto.createdBy = user.id;
    const result = await this.accountService.createStaff(createStaffDto);
    return createSuccessResponse(MESSAGE_CODES.DATA_CREATED, MessageType.SUCCESS, result);
  }

  @Get('staff/:id/audit-logs')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN)
  @Permissions(PermissionType.READ, 'staff')
  @Throttle({ default: { limit: 50, ttl: 60000 } })
  @ApiOperation({ summary: 'Get staff audit logs by staff account ID' })
  async getStaffAuditLogs(
    @Param('id') id: string,
    @Query() query: any,
  ) {
    const result = await this.accountService.getStaffAuditLogs(id, query);
    return createSuccessResponse(MESSAGE_CODES.DATA_RETRIEVED, MessageType.SUCCESS, result);
  }

  @Get('staff/count')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'staff')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Get staff count statistics' })
  async getStaffCount() {
    const result = await this.accountService.getStaffCount();
    return createSuccessResponse(MESSAGE_CODES.DATA_RETRIEVED, MessageType.SUCCESS, result);
  }

  @Post('users')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.CREATE, 'users')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Create new user account' })
  @ApiResponse({ type: CreateUserResponseDto })
  async createUser(
    @Body() createUserDto: CreateUserDto,
    @CurrentUser() user: IUser,
  ) {
    createUserDto.createdBy = user.id;
    const result = await this.accountService.createUser(createUserDto);
    return createSuccessResponse(MESSAGE_CODES.DATA_CREATED, MessageType.SUCCESS, result);
  }

  @Post('driver')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.CREATE, 'drivers')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Create new driver account' })
  @ApiResponse({ type: CreateUserResponseDto })
  async createDriver(
    @Body() dto: CreateDriverDto,
    @CurrentUser() user: IUser,
  ) {
    dto.createdBy = user.id;
    const result = await this.accountService.createDriver(dto);
    return createSuccessResponse(MESSAGE_CODES.DATA_CREATED, MessageType.SUCCESS, result);
  }

  @Get('profile/detailed')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Serialize(DetailedAccountResponseDto)
  @ApiOperation({ summary: 'Get detailed current user profile with stats' })
  @ApiResponse({ type: DetailedAccountResponseDto })
  async getDetailedProfile(@CurrentUser() user: IUser) {
    const result = await this.accountService.getDetailedAccountInfo(user.id);
    return createSuccessResponse(MESSAGE_CODES.DATA_RETRIEVED, MessageType.SUCCESS, result);
  }

  @Get('user/profile')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.USER)
  @ApiOperation({ summary: 'Get user profile' })
  async getUserProfile(@CurrentUser() user: IUser) {
    const result = await this.accountService.findUserProfile(user.id);
    return createSuccessResponse(MESSAGE_CODES.DATA_RETRIEVED, MessageType.SUCCESS, result);
  }

  @Get('driver/profile')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.DRIVER)
  @ApiOperation({ summary: 'Get driver profile' })
  async getDriverProfile(@CurrentUser() user: IUser) {
    const result = await this.accountService.findDriverProfile(user.id);
    return createSuccessResponse(MESSAGE_CODES.DATA_RETRIEVED, MessageType.SUCCESS, result);
  }

  @Get('admin/profile')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @ApiOperation({ summary: 'Get admin/subadmin/staff profile' })
  async getAdminProfile(@CurrentUser() user: IUser) {
    const result = await this.accountService.findAdminProfile(user.id);
    return createSuccessResponse(MESSAGE_CODES.DATA_RETRIEVED, MessageType.SUCCESS, result);
  }

  @Get('users/count')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Serialize(UsersCountResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'users')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Get users count statistics' })
  @ApiResponse({ type: UsersCountResponseDto })
  async getUsersCount() {
    const result = await this.accountService.getUsersCount();
    return createSuccessResponse(MESSAGE_CODES.DATA_RETRIEVED, MessageType.SUCCESS, result);
  }

  @Get('users')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Serialize(UserListResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'users')
  @Throttle({ default: { limit: 50, ttl: 60000 } })
  @ApiOperation({ summary: 'Get all users' })
  @ApiResponse({ type: UserListResponseDto })
  async findAllUsers(@Query() query: AccountQueryDto) {
    return this.accountService.findAllUsers(query);
  }

  @Get('users/:id')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Serialize(UserByIdResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'users')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Get user by ID' })
  @ApiResponse({ type: UserByIdResponseDto })
  async findUserById(@Param('id') id: string) {
    return this.accountService.findUserById(id);
  }

  @Get('drivers/count')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Serialize(DriversCountResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'drivers')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Get drivers count statistics' })
  @ApiResponse({ type: DriversCountResponseDto })
  async getDriversCount() {
    const result = await this.accountService.getDriversCount();
    return createSuccessResponse(MESSAGE_CODES.DATA_RETRIEVED, MessageType.SUCCESS, result);
  }

  @Get('drivers')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Serialize(DriverListResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'drivers')
  @Throttle({ default: { limit: 50, ttl: 60000 } })
  @ApiOperation({ summary: 'Get all drivers with essential fields' })
  @ApiResponse({ type: DriverListResponseDto })
  async findAllDrivers(@Query() query: AccountQueryDto) {
    return this.accountService.findAllDrivers(query);
  }

  @Get('drivers/:id')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Serialize(DriverByIdResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'drivers')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Get driver by ID with all details' })
  @ApiResponse({ type: DriverByIdResponseDto })
  async findDriverById(@Param('id') id: string) {
    return this.accountService.findDriverById(id);
  }

  @Patch('user/profile')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.USER)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Update user own profile' })
  @ApiResponse({ type: EmptyResponseDto })
  async updateUserProfile(
    @Body() updateDto: UpdateUserDetailsDto,
    @CurrentUser() user: IUser,
  ) {
    await this.accountService.updateUserDetails(user.id, updateDto, user.id);
    return createSuccessResponse(MESSAGE_CODES.DATA_UPDATED, MessageType.SUCCESS, {});
  }

  @Patch('user/location')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.USER)
  @Throttle({ default: { limit: 100, ttl: 60000 } })
  @ApiOperation({ summary: 'Update user location' })
  @ApiResponse({ type: EmptyResponseDto })
  async updateUserLocation(
    @Body() dto: UpdateUserLocationDto,
    @CurrentUser() user: IUser,
  ) {
    await this.accountService.updateUserLocation(user.id, dto.latitude, dto.longitude);
    return createSuccessResponse(MESSAGE_CODES.DATA_UPDATED, MessageType.SUCCESS, {});
  }

  @Patch('driver/profile')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.DRIVER)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Update driver own profile' })
  @ApiResponse({ type: EmptyResponseDto })
  async updateDriverProfile(
    @Body() updateDto: UpdateDriverProfileDto,
    @CurrentUser() user: IUser,
  ) {
    await this.accountService.updateDriverProfile(user.id, updateDto, user.id);
    return createSuccessResponse(MESSAGE_CODES.DATA_UPDATED, MessageType.SUCCESS, {});
  }

  @Patch('admin/profile')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Update admin/subadmin/staff own profile (cannot change email/phone)' })
  @ApiResponse({ type: EmptyResponseDto })
  async updateAdminProfile(
    @Body() updateDto: UpdateAdminProfileDto,
    @CurrentUser() user: IUser,
  ) {
    updateDto.updatedBy = user.id;
    await this.accountService.updateAdminProfile(user.id, updateDto, user.id);
    return createSuccessResponse(MESSAGE_CODES.DATA_UPDATED, MessageType.SUCCESS, {});
  }

  @Patch('admin/password')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Update admin/subadmin/staff password' })
  @ApiResponse({ type: EmptyResponseDto })
  async updateAdminPassword(
    @Body() dto: UpdatePasswordDto,
    @CurrentUser() user: IUser,
  ) {
    await this.accountService.updateAdminPassword(user.id, dto.currentPassword, dto.newPassword);
    return createSuccessResponse(MESSAGE_CODES.PASSWORD_CHANGED, MessageType.SUCCESS, {});
  }

  @Patch('users/status/:id')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'users')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Update user status' })
  async updateUserStatus(
    @Param('id') id: string,
    @Body() updateDto: UpdateUserStatusDto,
    @CurrentUser() user: IUser,
  ) {
    await this.accountService.updateUserStatus(id, updateDto.status, user.id);
    return createSuccessResponse(MESSAGE_CODES.DATA_UPDATED, MessageType.SUCCESS, {});
  }

  @Patch('users/segment/:id')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'users')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Update user segment' })
  @ApiResponse({ type: EmptyResponseDto })
  async updateUserSegment(
    @Param('id') id: string,
    @Body() updateDto: UpdateUserSegmentDto,
    @CurrentUser() user: IUser,
  ) {
    await this.accountService.updateUserSegment(id, updateDto.userSegment, user.id);
    return createSuccessResponse(MESSAGE_CODES.DATA_UPDATED, MessageType.SUCCESS, {});
  }

  @Patch('users/details/:id')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'users')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Update user details' })
  @ApiResponse({ type: EmptyResponseDto })
  async updateUserDetails(
    @Param('id') id: string,
    @Body() updateDto: UpdateUserDetailsDto,
    @CurrentUser() user: IUser,
  ) {
    await this.accountService.updateUserDetails(id, updateDto, user.id);
    return createSuccessResponse(MESSAGE_CODES.DATA_UPDATED, MessageType.SUCCESS, {});
  }

  @Patch('drivers/active-status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN, UserRoles.DRIVER)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Update driver active status' })
  @ApiResponse({ type: EmptyResponseDto })
  async updateDriverActiveStatus(
    @Param('id') id: string,
    @Body() updateDto: UpdateDriverActiveStatusDto,
    @CurrentUser() user: IUser,
  ) {
    await this.accountService.updateDriverActiveStatus(updateDto.activeStatus, user.id);
    return createSuccessResponse(MESSAGE_CODES.DATA_UPDATED, MessageType.SUCCESS, {});
  }

  @Patch('drivers/status/:id')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'drivers')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Update driver account status' })
  @ApiResponse({ type: EmptyResponseDto })
  async updateDriverStatus(
    @Param('id') id: string,
    @Body() updateDto: UpdateUserStatusDto,
    @CurrentUser() user: IUser,
  ) {
    await this.accountService.updateDriverStatus(id, updateDto.status, user.id);
    return createSuccessResponse(MESSAGE_CODES.DATA_UPDATED, MessageType.SUCCESS, {});
  }

  @Patch('drivers/verified/:id')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'drivers')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Update driver verification status' })
  @ApiResponse({ type: EmptyResponseDto })
  async updateDriverVerification(
    @Param('id') id: string,
    @Body() updateDto: { isVerified: boolean },
    @CurrentUser() user: IUser,
  ) {
    await this.accountService.updateDriverVerification(id, updateDto.isVerified, user.id);
    return createSuccessResponse(MESSAGE_CODES.DATA_UPDATED, MessageType.SUCCESS, {});
  }

  @Patch('drivers/details/:id')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'drivers')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Update driver details' })
  @ApiResponse({ type: EmptyResponseDto })
  async updateDriverDetails(
    @Param('id') id: string,
    @Body() updateDto: UpdateDriverDetailsDto,
    @CurrentUser() user: IUser,
  ) {
    await this.accountService.updateDriverDetails(id, updateDto, user.id);
    return createSuccessResponse(MESSAGE_CODES.DATA_UPDATED, MessageType.SUCCESS, {});
  }

  @Patch('drivers/services/:id')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'drivers')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Update driver service types, transmission types, and vehicle types' })
  @ApiResponse({ type: EmptyResponseDto })
  async updateDriverServices(
    @Param('id') id: string,
    @Body() updateDto: UpdateDriverServicesDto,
    @CurrentUser() user: IUser,
  ) {
    await this.accountService.updateDriverServices(
      id,
      updateDto.serviceTypeIds,
      updateDto.transmissionTypeIds,
      updateDto.vehicleTypeIds,
      user.id
    );
    return createSuccessResponse(MESSAGE_CODES.DATA_UPDATED, MessageType.SUCCESS, {});
  }

  @Patch('users/suspend/:id')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'users')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Suspend user account and send email notification' })
  @ApiResponse({ type: EmptyResponseDto })
  async suspendUser(
    @Param('id') id: string,
    @Body() dto: SuspendAccountDto,
    @CurrentUser() user: IUser,
  ) {
    await this.accountService.suspendUser(id, dto, user.id);
    return createSuccessResponse(MESSAGE_CODES.DATA_UPDATED, MessageType.SUCCESS, {});
  }

  @Patch('users/activate/:id')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'users')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Activate user account and send email notification' })
  @ApiResponse({ type: EmptyResponseDto })
  async activateUser(
    @Param('id') id: string,
    @Body() dto: ActivateAccountDto,
    @CurrentUser() user: IUser,
  ) {
    await this.accountService.activateUser(id, dto, user.id);
    return createSuccessResponse(MESSAGE_CODES.DATA_UPDATED, MessageType.SUCCESS, {});
  }

  @Patch('drivers/suspend/:id')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'drivers')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Suspend driver account, set unverified, and send email notification' })
  @ApiResponse({ type: EmptyResponseDto })
  async suspendDriver(
    @Param('id') id: string,
    @Body() dto: SuspendAccountDto,
    @CurrentUser() user: IUser,
  ) {
    await this.accountService.suspendDriver(id, dto, user.id);
    return createSuccessResponse(MESSAGE_CODES.DATA_UPDATED, MessageType.SUCCESS, {});
  }

  @Patch('drivers/activate/:id')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'drivers')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Activate driver account, set verified, and send email notification' })
  @ApiResponse({ type: EmptyResponseDto })
  async activateDriver(
    @Param('id') id: string,
    @Body() dto: ActivateAccountDto,
    @CurrentUser() user: IUser,
  ) {
    await this.accountService.activateDriver(id, dto, user.id);
    return createSuccessResponse(MESSAGE_CODES.DATA_UPDATED, MessageType.SUCCESS, {});
  }

  @Delete('users/:id')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.DELETE, 'users')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Delete user account (soft delete) with reason' })
  @ApiResponse({ type: EmptyResponseDto })
  async deleteUser(
    @Param('id') id: string,
    @Body() dto: DeleteAccountDto,
    @CurrentUser() user: IUser,
  ) {
    await this.accountService.deleteAccount(id, dto, user.id);
    return createSuccessResponse(MESSAGE_CODES.DATA_DELETED, MessageType.SUCCESS, {});
  }

  @Delete('user/profile')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.USER)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({ summary: 'User deletes their own account (soft delete) with reason' })
  @ApiResponse({ type: EmptyResponseDto })
  async deleteOwnUserAccount(
    @Body() dto: DeleteAccountDto,
    @CurrentUser() user: IUser,
  ) {
    await this.accountService.deleteAccount(user.id, dto, user.id);
    return createSuccessResponse(MESSAGE_CODES.DATA_DELETED, MessageType.SUCCESS, {});
  }

  @Delete('drivers/:id')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.DELETE, 'drivers')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Delete driver account (soft delete) with reason' })
  @ApiResponse({ type: EmptyResponseDto })
  async deleteDriver(
    @Param('id') id: string,
    @Body() dto: DeleteAccountDto,
    @CurrentUser() user: IUser,
  ) {
    await this.accountService.deleteAccount(id, dto, user.id);
    return createSuccessResponse(MESSAGE_CODES.DATA_DELETED, MessageType.SUCCESS, {});
  }

  @Delete('driver/profile')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.DRIVER)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({ summary: 'Driver deletes their own account (soft delete) with reason' })
  @ApiResponse({ type: EmptyResponseDto })
  async deleteOwnDriverAccount(
    @Body() dto: DeleteAccountDto,
    @CurrentUser() user: IUser,
  ) {
    await this.accountService.deleteAccount(user.id, dto, user.id);
    return createSuccessResponse(MESSAGE_CODES.DATA_DELETED, MessageType.SUCCESS, {});
  }

  @Get('nearby/drivers')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.USER)
  @Throttle({ default: { limit: 50, ttl: 60000 } })
  @ApiOperation({ summary: 'Get nearby drivers for user' })
  async getNearbyDrivers(@Query() dto: NearbyLocationDto) {
    const drivers = await this.accountService.getNearbyDrivers(dto.latitude, dto.longitude, dto.radius, dto.limit);
    return createSuccessResponse(MESSAGE_CODES.DATA_RETRIEVED, MessageType.SUCCESS, drivers);
  }

  @Get('nearby/users')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.DRIVER)
  @Throttle({ default: { limit: 50, ttl: 60000 } })
  @ApiOperation({ summary: 'Get nearby users for driver' })
  async getNearbyUsers(@Query() dto: NearbyLocationDto) {
    const users = await this.accountService.getNearbyUsers(dto.latitude, dto.longitude, dto.radius, dto.limit);
    return createSuccessResponse(MESSAGE_CODES.DATA_RETRIEVED, MessageType.SUCCESS, users);
  }

  @Delete('users/hard-delete/:id')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.DELETE, 'users')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({ summary: 'Permanently delete user account (hard delete) - Cannot be recovered' })
  @ApiResponse({ type: EmptyResponseDto })
  async hardDeleteUser(
    @Param('id') id: string,
    @Body() dto: HardDeleteAccountDto,
    @CurrentUser() user: IUser,
  ) {
    await this.accountService.hardDeleteUser(id, dto, user.id);
    return createSuccessResponse(MESSAGE_CODES.DATA_DELETED, MessageType.SUCCESS, {});
  }

  @Delete('drivers/hard-delete/:id')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.DELETE, 'drivers')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({ summary: 'Permanently delete driver account (hard delete) - Cannot be recovered' })
  @ApiResponse({ type: EmptyResponseDto })
  async hardDeleteDriver(
    @Param('id') id: string,
    @Body() dto: HardDeleteAccountDto,
    @CurrentUser() user: IUser,
  ) {
    await this.accountService.hardDeleteDriver(id, dto, user.id);
    return createSuccessResponse(MESSAGE_CODES.DATA_DELETED, MessageType.SUCCESS, {});
  }

  @Get('id-card/:id/view')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'staff')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'View ID card — returns { front, back } objects for admin/subadmin/staff' })
  async viewIdCard(
    @Param('id') id: string,
  ) {
    const result: IdCardBothSidesResult = await this.accountService.generateIdCardBothSides(id);
    return createSuccessResponse(MESSAGE_CODES.DATA_RETRIEVED, MessageType.SUCCESS, result);
  }

  @Get('id-card/:id/download')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'staff')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Download ID card as PDF for admin/subadmin/staff' })
  async downloadIdCard(
    @Param('id') id: string,
    @Res() res: any,
  ) {
    const result = await this.accountService.generateIdCardCombined(id);
    res.header('Content-Type', 'application/pdf');
    res.header('Content-Disposition', `attachment; filename="${result.filename}"`);
    res.header('Content-Length', result.data.length);
    res.send(result.data);
  }

  @Get('my-id-card/view')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'View own ID card — returns { front, back } objects' })
  async viewMyIdCard(
    @CurrentUser() user: IUser,
  ) {
    const result: IdCardBothSidesResult = await this.accountService.generateIdCardBothSides(user.id);
    return createSuccessResponse(MESSAGE_CODES.DATA_RETRIEVED, MessageType.SUCCESS, result);
  }

  @Get('my-id-card/download')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Download own ID card as PDF' })
  async downloadMyIdCard(
    @CurrentUser() user: IUser,
    @Res() res: any,
  ) {
    const result = await this.accountService.generateIdCardCombined(user.id);
    res.header('Content-Type', 'application/pdf');
    res.header('Content-Disposition', `attachment; filename="${result.filename}"`);
    res.header('Content-Length', result.data.length);
    res.send(result.data);
  }
}