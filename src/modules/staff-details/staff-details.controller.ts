/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { CacheInterceptor, CacheKey, CacheTTL } from '@nestjs/cache-manager';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpStatus,
  Inject,
  Param,
  Patch,
  Query,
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
import { Permissions } from '../../core/decorators/permissions.decorator';
import { ResponseMessage } from '../../core/decorators/response-message.decorator';
import { Roles } from '../../core/decorators/roles.decorator';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../core/guards/permissions.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import { Serialize } from '../../core/interceptors/serialize.interceptor';
import type { IUser } from '../../core/interfaces/user.interface';
import type { PaginatedResult } from '../../core/interfaces/paginated-result.interface';
import { EmptyResponseDto } from '../../shared/dto/base-response.dto';
import { UserRoles } from '../../shared/enums/accouts.enum';
import { MessageType } from '../../shared/enums/message-type.enum';
import { PermissionType } from '../../shared/enums/permissions.enum';
import { CustomException } from '../../shared/exceptions/custom.exception';
import { MenuPermissionsResponseDto } from '../account-perms/dto/menu-permissions-response.dto';
import { QueryAccountPermissionDto } from '../account-perms/dto/query-account-permission.dto';
import { IAccountPermissionsService } from '../account-perms/interfaces/account-permissions-service.interface';
import { QueryStaffDetailDto } from './dto/query-staff-detail.dto';
import {
  StaffDetailResponseDto,
  StaffListResponseDto,
} from './dto/staff-detail-response.dto';
import { UpdateStaffDetailDto } from './dto/update-staff-detail.dto';
import { UpdateStaffStatusDto } from './dto/update-staff-status.dto';
import { StaffDetail } from './entities/staff-detail.entity';
import { IStaffDetailsService } from './interfaces/staff-details-service.interface';

@ApiTags('Staff Details')
@Controller('staff-details')
@UseGuards(JwtAuthGuard, RolesGuard)
// @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
export class StaffDetailsController {
  constructor(
    @Inject('IStaffDetailsService')
    private readonly staffDetailsService: IStaffDetailsService,
    @Inject('IAccountPermissionsService')
    private readonly accountPermissionsService: IAccountPermissionsService,
  ) { }

  @Get()
  @ResponseMessage('DATA_004')
  @Serialize(StaffListResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'staff')
  @UseInterceptors(CacheInterceptor)
  @CacheKey('protected_staff_details')
  @CacheTTL(120)
  @Throttle({ default: { limit: 50, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all staff details' })
  @ApiResponse({ type: [StaffListResponseDto] })
  findAll(
    @Query() query: QueryStaffDetailDto,
    @CurrentUser() user: IUser,
  ): Promise<PaginatedResult<StaffDetail>> {
    if (user.role !== UserRoles.ADMIN) {
      query.settingId = user.settingId;
    }
    return this.staffDetailsService.findAll(query);
  }

  @Get(':id')
  @ResponseMessage('DATA_004')
  @Serialize(StaffDetailResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'staff')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get staff detail by ID' })
  @ApiResponse({ type: StaffDetailResponseDto })
  findOne(@Param('id') id: string): Promise<StaffDetailResponseDto> {
    return this.staffDetailsService.findOne(id);
  }

  @Get('profile')
  @ResponseMessage('DATA_004')
  @Serialize(StaffDetailResponseDto)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get staff detail by ID' })
  @ApiResponse({ type: StaffDetailResponseDto })
  findProfile(@CurrentUser() user: IUser): Promise<StaffDetailResponseDto> {
    return this.staffDetailsService.findOne(user.id);
  }

  @Patch(':id')
  @ResponseMessage('DATA_002')
  @Serialize(StaffDetailResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'staff')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update staff detail' })
  @ApiResponse({ type: StaffDetailResponseDto })
  async update(
    @Param('id') id: string,
    @Body() updateStaffDetailDto: UpdateStaffDetailDto,
    @CurrentUser() user: IUser,
  ): Promise<StaffDetail> {
    updateStaffDetailDto.updatedBy = user.id;
    return this.staffDetailsService.update(id, updateStaffDetailDto);
  }

  @Patch(':id/status')
  @ResponseMessage('DATA_002')
  @Serialize(EmptyResponseDto)
  @Roles(UserRoles.ADMIN)
  @Permissions(PermissionType.UPDATE, 'staff-detail')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update staff status' })
  @ApiResponse({ type: EmptyResponseDto })
  async updateStatus(
    @Param('id') id: string,
    @Body() updateStatusDto: UpdateStaffStatusDto,
    @CurrentUser() user: IUser,
  ): Promise<void> {
    await this.staffDetailsService.updateStatus(id, updateStatusDto.status, user.id);
  }

  @Delete(':id')
  @ResponseMessage('DATA_003')
  @Serialize(EmptyResponseDto)
  @Roles(UserRoles.ADMIN)
  @Permissions(PermissionType.DELETE, 'staff')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete staff' })
  @ApiResponse({ type: EmptyResponseDto })
  async remove(@Param('id') id: string): Promise<void> {
    await this.staffDetailsService.remove(id);
  }

  @Get(':id/permissions')
  @ResponseMessage('DATA_004')
  @Serialize(MenuPermissionsResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get staff menu permissions (read-only)' })
  @ApiResponse({ type: MenuPermissionsResponseDto })
  async getPermissions(
    @Param('id') id: string,
    @Query() query: QueryAccountPermissionDto,
  ): Promise<any> {
    if (!id || id === 'undefined' || id === 'null') {
      throw new CustomException(
        { code: 'INVALID_ID', message: 'Invalid staff ID provided' },
        MessageType.ERROR,
        HttpStatus.BAD_REQUEST,
      );
    }

    const staff = await this.staffDetailsService.findOne(id);
    query.accountId = staff.accountId;
    return this.accountPermissionsService.findAll(query);
  }
}


