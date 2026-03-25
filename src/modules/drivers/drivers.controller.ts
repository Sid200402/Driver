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
  Put,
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
import { DriversService } from './drivers.service';
import { UploadDocumentDto } from './dto/upload-document.dto';
import { VerifyDocumentDto, ReuploadDocumentDto } from './dto/verify-document.dto';
import { UpdateDriverServicesDto } from './dto/update-driver-services.dto';
import {
  DriverBasicProfileDto,
  DriverAddressDto,
  DriverExperienceDto,
  DriverSelfieDto,
} from '../auth/dto/driver-registration-steps.dto';
import { AddDriverServiceDto } from './dto/add-driver-service.dto';
import { Account } from '../account/entities/account.entity';
import { AdminDocumentsQueryDto } from './dto/admin-documents-query.dto';
import { PaginationDto } from '../../shared/dto/pagination.dto';
import { Query } from '@nestjs/common';
import { RegistrationProgressResponseDto } from './dto/registration-progress-response.dto';

@ApiTags('Drivers')
@Controller('drivers')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class DriversController {
  constructor(private readonly driversService: DriversService) { }


  @Post('registration/basic-profile')
  @Roles(UserRoles.DRIVER)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Step 1: Complete basic profile (name, gender, DOB, email, device info)' })
  async updateBasicProfile(
    @Body() profileDto: DriverBasicProfileDto,
    @CurrentUser() user: Account,
  ) {
    const result = await this.driversService.updateBasicProfile(user.id, profileDto);
    return createSuccessResponse(MESSAGE_CODES.DATA_UPDATED, MessageType.SUCCESS, result);
  }

  @Post('registration/address')
  @Roles(UserRoles.DRIVER)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Step 4: Update address details' })
  async updateAddress(
    @Body() addressDto: DriverAddressDto,
    @CurrentUser() user: Account,
  ) {
    const result = await this.driversService.updateAddress(user.id, addressDto);
    return createSuccessResponse(MESSAGE_CODES.DATA_UPDATED, MessageType.SUCCESS, result);
  }

  @Post('registration/experience')
  @Roles(UserRoles.DRIVER)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Step 5: Update experience and driving info' })
  async updateExperience(
    @Body() experienceDto: DriverExperienceDto,
    @CurrentUser() user: Account,
  ) {
    const result = await this.driversService.updateExperience(user.id, experienceDto);
    return createSuccessResponse(MESSAGE_CODES.DATA_UPDATED, MessageType.SUCCESS, result);
  }

  @Post('registration/services')
  @Roles(UserRoles.DRIVER)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Step 5.5: Add driver service configurations (service types, transmissions, vehicle types)' })
  async addDriverServices(
    @Body() serviceDto: AddDriverServiceDto,
    @CurrentUser() user: Account,
  ) {
    const result = await this.driversService.addDriverServices(user.id, serviceDto);
    return createSuccessResponse(MESSAGE_CODES.DATA_UPDATED, MessageType.SUCCESS, result);
  }

  @Post('registration/selfie')
  @Roles(UserRoles.DRIVER)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Step 7: Upload selfie for verification' })
  async updateSelfie(
    @Body() selfieDto: DriverSelfieDto,
    @CurrentUser() user: Account,
  ) {
    const result = await this.driversService.updateSelfie(user.id, selfieDto);
    return createSuccessResponse(MESSAGE_CODES.DATA_UPDATED, MessageType.SUCCESS, result);
  }

  @Patch('registration/accept-terms')
  @Roles(UserRoles.DRIVER)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({ summary: 'Step 8: Accept terms and conditions (auto-submits application)' })
  async acceptTerms(@CurrentUser() user: Account) {
    const result = await this.driversService.acceptTerms(user.id);
    return createSuccessResponse(MESSAGE_CODES.DATA_UPDATED, MessageType.SUCCESS, result);
  }

  @Post('documents')
  @Roles(UserRoles.DRIVER)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Upload driver document' })
  async uploadDocument(
    @Param('id') driverId: string,
    @Body() uploadDto: UploadDocumentDto,
    @CurrentUser() user: Account,
  ) {
    const result = await this.driversService.uploadDocument(user.id, uploadDto);
    return createSuccessResponse(MESSAGE_CODES.DATA_CREATED, MessageType.SUCCESS, result);
  }

  @Get('documents')
  @Roles(UserRoles.DRIVER)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Get all uploaded documents' })
  async getDocuments(@CurrentUser() user: Account) {
    const documents = await this.driversService.getDriverDocuments(user.id);
    return createSuccessResponse(MESSAGE_CODES.DATA_RETRIEVED, MessageType.SUCCESS, { documents });
  }

  @Post('application/submit')
  @Roles(UserRoles.DRIVER)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({ summary: 'Submit application for review' })
  async submitApplication(@CurrentUser() user: Account) {
    await this.driversService.submitApplication(user.id);
    return createSuccessResponse(MESSAGE_CODES.DATA_CREATED, MessageType.SUCCESS);
  }


  @Get('registration/progress')
  @ResponseMessage('DATA_004')
  @Roles(UserRoles.DRIVER)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Get registration progress' })
  @ApiResponse({ status: 200, type: RegistrationProgressResponseDto })
  async getRegistrationProgress(@CurrentUser() user: Account) {
    const progress = await this.driversService.getRegistrationProgress(user.id);
    return { data: progress };
  }


  @Get('profile')
  @ResponseMessage('DATA_004')
  @Roles(UserRoles.DRIVER)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Get driver profile' })
  async getProfile(@CurrentUser() user: Account) {
    const profile = await this.driversService.getDriverProfile(user.id);
    return { data: profile };
  }

  @Get('application/status')
  @ResponseMessage('DATA_004')
  @Roles(UserRoles.DRIVER)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Check driver application status' })
  async getApplicationStatus(@CurrentUser() user: Account) {
    const status = await this.driversService.getApplicationStatus(user.id);
    return { data: status };
  }

  @Patch('documents/:documentId/reupload')
  @Roles(UserRoles.DRIVER)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Re-upload rejected document' })
  async reuploadDocument(
    @Param('documentId') documentId: string,
    @Body() reuploadDto: ReuploadDocumentDto,
    @CurrentUser() user: Account,
  ) {
    await this.driversService.reuploadDocument(
      user.id,
      documentId,
      reuploadDto.frontImageUrl,
      reuploadDto.backImageUrl
    );
    return createSuccessResponse(MESSAGE_CODES.DATA_UPDATED, MessageType.SUCCESS, {});
  }


  @Put('services')
  @Roles(UserRoles.DRIVER)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Update driver services' })
  async updateDriverServices(
    @Body() serviceDto: UpdateDriverServicesDto,
    @CurrentUser() user: Account,
  ) {
    await this.driversService.updateDriverServices(user.id, serviceDto);
    return createSuccessResponse(MESSAGE_CODES.DATA_UPDATED, MessageType.SUCCESS, {});
  }

  @Post('location')
  @Roles(UserRoles.DRIVER)
  @Throttle({ default: { limit: 100, ttl: 60000 } })
  @ApiOperation({ summary: 'Update driver location and zone' })
  async updateLocation(
    @Body() locationDto: { latitude: number; longitude: number },
    @CurrentUser() user: Account,
  ) {
    await this.driversService.updateDriverLocation(user.id, locationDto.latitude, locationDto.longitude);
    return createSuccessResponse(MESSAGE_CODES.DATA_UPDATED, MessageType.SUCCESS, {});
  }

  @Get('admin/all-documents')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Get all driver documents (Admin)' })
  async getAllDocuments(@Query() query: AdminDocumentsQueryDto) {
    const result = await this.driversService.getAllDriverDocuments(query);
    return createSuccessResponse(MESSAGE_CODES.DATA_RETRIEVED, MessageType.SUCCESS, result);
  }

  @Get('statistics')
  @Roles(UserRoles.DRIVER)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Get driver statistics (rating, reviews, upcoming rides, total income)' })
  async getStatistics(@CurrentUser() user: Account) {
    const stats = await this.driversService.getDriverStatistics(user.id);
    return createSuccessResponse(MESSAGE_CODES.DATA_RETRIEVED, MessageType.SUCCESS, stats);
  }

  @Get('earnings/history')
  @Roles(UserRoles.DRIVER)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Get earnings history (completed rides with earnings breakdown)' })
  async getEarningsHistory(
    @CurrentUser() user: Account,
    @Query() paginationDto: PaginationDto
  ) {
    const history = await this.driversService.getEarningsHistory(user.id, paginationDto.offset, paginationDto.limit);
    return createSuccessResponse(MESSAGE_CODES.DATA_RETRIEVED, MessageType.SUCCESS, history);
  }
}
