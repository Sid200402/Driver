/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { Public } from '../../core/decorators/public.decorator';
import { ResponseMessage } from '../../core/decorators/response-message.decorator';
import { Roles } from '../../core/decorators/roles.decorator';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import type { IUser } from '../../core/interfaces/user.interface';
import { UserRoles } from '../../shared/enums/accouts.enum';
import { DefaultStatus } from '../../shared/enums/status.enum';
import { FaqType } from '../../shared/enums/faq-type.enum';
import { CreateFaqDto, QueryFaqDto, UpdateFaqDto, BulkReorderFaqDto } from './dto/faq.dto';
import { FaqService } from './faq.service';

@ApiTags('FAQ')
@Controller('faq')
export class FaqController {
  constructor(private readonly faqService: FaqService) { }

  @Post('admin')
  @ResponseMessage('DATA_001')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[ADMIN] Create FAQ' })
  createFaq(@Body() createDto: CreateFaqDto, @CurrentUser() user: IUser) {
    createDto.createdBy = user.id;
    createDto.updatedBy = user.id;
    return this.faqService.createFaq(createDto);
  }

  @Get('admin')
  @ResponseMessage('DATA_004')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[ADMIN] Get all FAQs' })
  findAllFaqs(@Query() query: QueryFaqDto) {
    return this.faqService.findAllFaqs(query);
  }

  @Get('admin/:id')
  @ResponseMessage('DATA_004')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[ADMIN] Get FAQ by ID' })
  findOneFaq(@Param('id') id: string) {
    return this.faqService.findOneFaq(id);
  }

  @Patch('admin/:id')
  @ResponseMessage('DATA_002')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[ADMIN] Update FAQ' })
  updateFaq(@Param('id') id: string, @Body() updateDto: UpdateFaqDto, @CurrentUser() user: IUser) {
    updateDto.updatedBy = user.id;
    return this.faqService.updateFaq(id, updateDto);
  }

  @Patch('admin/:id/:status')
  @ResponseMessage('DATA_002')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[ADMIN] Update FAQ status (ACTIVE, DEACTIVE, DELETED, PENDING)' })
  updateFaqStatus(@Param('id') id: string, @Param('status') status: DefaultStatus, @CurrentUser() user: IUser) {
    return this.faqService.updateFaqStatus(id, status, user.id);
  }

  @Delete('admin/:id/soft')
  @ResponseMessage('DATA_003')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[ADMIN] Soft delete FAQ' })
  softDeleteFaq(@Param('id') id: string, @CurrentUser() user: IUser) {
    return this.faqService.updateFaqStatus(id, DefaultStatus.DELETED, user.id);
  }

  @Delete('admin/:id/hard')
  @ResponseMessage('DATA_003')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[ADMIN] Hard delete FAQ' })
  hardDeleteFaq(@Param('id') id: string) {
    return this.faqService.hardDeleteFaq(id);
  }

  @Get('app/:type')
  @Public()
  @ResponseMessage('DATA_004')
  @ApiOperation({ summary: '[APP] Get FAQ categories with FAQs by type (USER/DRIVER), optionally filter by categoryId' })
  async findFaqsByType(@Param('type') type: FaqType, @Query('categoryId') categoryId?: string) {
    console.log('=== FAQ Controller Debug ===');
    console.log('Received type:', type);
    console.log('Received categoryId:', categoryId);
    console.log('FaqType enum values:', Object.values(FaqType));
    
    const result = await this.faqService.findFaqsByType(type, categoryId);
    console.log('Controller result:', JSON.stringify(result, null, 2));
    
    return result;
  }

  @Patch('admin/bulk-reorder')
  @ResponseMessage('DATA_002')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[ADMIN] Bulk reorder FAQs (for drag & drop)' })
  async bulkReorder(@Body() dto: BulkReorderFaqDto, @CurrentUser() user: IUser) {
    dto.updatedBy = user.id;
    await this.faqService.bulkReorder(dto.items, dto.updatedBy);
    return { data: {} };
  }
}
