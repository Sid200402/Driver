/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Query,
  UseGuards,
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
import { ApplicationMonitoringService } from './application-monitoring.service';
import { ApplicationQueryDto, UpdateDocumentStatusDto, GranularApprovalDto, AcceptAgreementDto, RejectSectionDto } from './dto/application-monitoring.dto';
import { ApplicationListResponseDto, ApplicationDetailResponseDto } from './dto/application-response.dto';
import { ApplicationMonitoring } from './entities/application-monitoring.entity';

import { PermissionsGuard } from '../../core/guards/permissions.guard';
import { Permissions } from '../../core/decorators/permissions.decorator';
import { PermissionType } from '../../shared/enums/permissions.enum';

@ApiTags('Application Monitoring')
@Controller('applications')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@ApiBearerAuth()
export class ApplicationMonitoringController {
  constructor(
    private readonly applicationMonitoringService: ApplicationMonitoringService,
  ) { }

  @Get('dashboard/stats')
  @Permissions(PermissionType.READ, 'driver_applications')
  @ResponseMessage('DATA_004')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Get dashboard statistics' })
  async getDashboardStats(): Promise<{
    pendingReview: number;
    backgroundChecks: number;
    approvedToday: number;
    documentsPending: number;
  }> {
    return this.applicationMonitoringService.getDashboardStats();
  }

  @Get()
  @Permissions(PermissionType.READ, 'driver_applications')
  @Serialize(ApplicationListResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 50, ttl: 60000 } })
  @ApiOperation({ summary: 'Get all driver applications' })
  @ApiResponse({ type: ApplicationListResponseDto })
  async findAllApplications(@Query() query: ApplicationQueryDto) {
    return this.applicationMonitoringService.findAllApplications(query);
  }

  @Get(':id')
  @Permissions(PermissionType.READ, 'driver_applications')
  @Serialize(ApplicationDetailResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 50, ttl: 60000 } })
  @ApiOperation({ summary: 'Get application by ID' })
  @ApiResponse({ type: ApplicationDetailResponseDto })
  async getApplicationById(@Param('id') id: string) {
    return this.applicationMonitoringService.getApplicationById(id);
  }

  @Patch('documents/status/:documentId')
  @Permissions(PermissionType.UPDATE, 'driver_applications')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Update document verification status' })
  @ApiResponse({ type: EmptyResponseDto })
  async updateDocumentStatus(
    @Param('documentId') documentId: string,
    @Body() updateDto: UpdateDocumentStatusDto,
    @CurrentUser() user: IUser,
  ) {
    await this.applicationMonitoringService.updateDocumentStatus(documentId, updateDto.verificationStatus, updateDto.rejectionReason, user.id);
    return createSuccessResponse(MESSAGE_CODES.DATA_UPDATED, MessageType.SUCCESS, {});
  }

  @Patch('granular-approval/:id')
  @Permissions(PermissionType.UPDATE, 'driver_applications')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Granular approval/rejection of application sections' })
  @ApiResponse({ type: EmptyResponseDto })
  async granularApproval(
    @Param('id') id: string,
    @Body() approvalDto: GranularApprovalDto,
    @CurrentUser() user: IUser,
  ) {
    await this.applicationMonitoringService.granularApproval(id, approvalDto, user.id);
    return createSuccessResponse(MESSAGE_CODES.DATA_UPDATED, MessageType.SUCCESS, {});
  }

  @Patch('reject-section/:id')
  @Permissions(PermissionType.UPDATE, 'driver_applications')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Reject specific section of application' })
  @ApiResponse({ type: EmptyResponseDto })
  async rejectSection(
    @Param('id') id: string,
    @Body() rejectDto: RejectSectionDto,
    @CurrentUser() user: IUser,
  ) {
    await this.applicationMonitoringService.rejectSection(id, rejectDto, user.id);
    return createSuccessResponse(MESSAGE_CODES.DATA_UPDATED, MessageType.SUCCESS, {});
  }
}

