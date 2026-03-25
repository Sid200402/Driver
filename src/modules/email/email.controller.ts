/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Body, Controller, Delete, Get, Inject, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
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
import { PermissionType } from '../../shared/enums/permissions.enum';
import { SendEmailDto } from './dto/send-email.dto';
import { SendTestEmailDto, UpdateEmailConfigDto } from './dto/email-config.dto';
import { CreateEmailTemplateDto, UpdateEmailTemplateDto } from './dto/email-template.dto';
import { QueryEmailTemplateDto } from './dto/query-email-template.dto';
import { EmailTemplateService } from './email-template.service';
import type { IEmailService } from './interfaces/email-service.interface';

@ApiTags('Email')
@Controller('email')
@UseGuards(JwtAuthGuard, RolesGuard)
export class EmailController {
  constructor(
    @Inject('IEmailService')
    private readonly emailService: IEmailService,
    private readonly emailTemplateService: EmailTemplateService,
  ) { }

  // Email Configuration
  @Get('config')
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_004')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'system_setup')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get email configuration' })
  async getEmailConfig() {
    const config = await this.emailService.getEmailConfig();
    return { data: config };
  }

  @Patch('config')
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_002')
  @Serialize(EmptyResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'system_setup')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update email configuration' })
  async updateEmailConfig(
    @Body() updateDto: UpdateEmailConfigDto,
    @CurrentUser() user: IUser,
  ): Promise<{ data: Record<string, never> }> {
    await this.emailService.updateEmailConfig(updateDto, user.id);
    return { data: {} };
  }

  @Post('test')
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_001')
  @Serialize(EmptyResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.CREATE, 'system_setup')
  @Throttle({ default: { limit: 3, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Send test email' })
  async sendTestEmail(@Body() testDto: SendTestEmailDto): Promise<{ data: Record<string, never> }> {
    await this.emailService.sendTestEmail(testDto.testEmail);
    return { data: {} };
  }

  @Get('templates')
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_004')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'system_setup')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all email templates' })
  async getEmailTemplates(@Query() query: QueryEmailTemplateDto): Promise<PaginatedResult<any>> {
    return this.emailTemplateService.findAll(query);
  }

  @Get('templates/:id')
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_004')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'system_setup')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get email template by ID' })
  async getEmailTemplate(@Param('id') id: string) {
    const template = await this.emailTemplateService.findOne(id);
    return { data: template };
  }

  @Post('templates')
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_001')
  @Serialize(EmptyResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.CREATE, 'system_setup')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create email template' })
  async createEmailTemplate(
    @Body() createDto: CreateEmailTemplateDto,
    @CurrentUser() user: IUser,
  ): Promise<{ data: Record<string, never> }> {
    await this.emailTemplateService.create(createDto, user.id);
    return { data: {} };
  }

  @Patch('templates/:id')
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_002')
  @Serialize(EmptyResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'system_setup')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update email template' })
  async updateEmailTemplate(
    @Param('id') id: string,
    @Body() updateDto: UpdateEmailTemplateDto,
    @CurrentUser() user: IUser,
  ): Promise<{ data: Record<string, never> }> {
    await this.emailTemplateService.update(id, updateDto, user.id);
    return { data: {} };
  }

  @Delete('templates/:id')
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_002')
  @Serialize(EmptyResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.DELETE, 'system_setup')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete email template' })
  async deleteEmailTemplate(@Param('id') id: string): Promise<{ data: Record<string, never> }> {
    await this.emailTemplateService.delete(id);
    return { data: {} };
  }

  @Post('send')
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_001')
  @Serialize(EmptyResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.CREATE, 'system_setup')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiResponse({ type: EmptyResponseDto })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Send email (Admin only)' })
  async sendEmail(@Body() sendEmailDto: SendEmailDto): Promise<{ data: Record<string, never> }> {
    await this.emailService.sendEmail({
      to: sendEmailDto.to,
      subject: sendEmailDto.subject,
      text: sendEmailDto.text,
      html: sendEmailDto.html,
    });
    return { data: {} };
  }
}

