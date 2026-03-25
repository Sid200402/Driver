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
import { CreateFaqCategoryDto, UpdateFaqCategoryDto, BulkReorderFaqCategoryDto } from './dto/faq-category.dto';
import { FaqCategoryService } from './faq-category.service';

@ApiTags('FAQ Categories')
@Controller('faq-categories')
export class FaqCategoryController {
  constructor(private readonly faqCategoryService: FaqCategoryService) { }

  @Post('admin')
  @ResponseMessage('DATA_001')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[ADMIN] Create FAQ category' })
  create(@Body() createDto: CreateFaqCategoryDto, @CurrentUser() user: IUser) {
    createDto.createdBy = user.id;
    createDto.updatedBy = user.id;
    return this.faqCategoryService.create(createDto);
  }

  @Get('admin')
  @ResponseMessage('DATA_004')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[ADMIN] Get all FAQ categories with FAQ count' })
  findAll(@Query() query: any) {
    return this.faqCategoryService.findAll(query);
  }

  @Get('admin/:id')
  @ResponseMessage('DATA_004')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[ADMIN] Get FAQ category by ID' })
  findOne(@Param('id') id: string) {
    return this.faqCategoryService.findOne(id);
  }

  @Patch('admin/:id')
  @ResponseMessage('DATA_002')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[ADMIN] Update FAQ category' })
  update(@Param('id') id: string, @Body() updateDto: UpdateFaqCategoryDto, @CurrentUser() user: IUser) {
    updateDto.updatedBy = user.id;
    return this.faqCategoryService.update(id, updateDto);
  }

  @Patch('admin/:id/:status')
  @ResponseMessage('DATA_002')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[ADMIN] Update FAQ category status' })
  updateStatus(@Param('id') id: string, @Param('status') status: DefaultStatus, @CurrentUser() user: IUser) {
    return this.faqCategoryService.updateStatus(id, status, user.id);
  }

  @Delete('admin/:id/soft')
  @ResponseMessage('DATA_003')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[ADMIN] Soft delete FAQ category' })
  softDelete(@Param('id') id: string, @CurrentUser() user: IUser) {
    return this.faqCategoryService.updateStatus(id, DefaultStatus.DELETED, user.id);
  }

  @Delete('admin/:id/hard')
  @ResponseMessage('DATA_003')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[ADMIN] Hard delete FAQ category' })
  hardDelete(@Param('id') id: string) {
    return this.faqCategoryService.hardDelete(id);
  }

  @Get('app/:type')
  @Public()
  @ResponseMessage('DATA_004')
  @ApiOperation({ summary: '[APP] Get active FAQ categories by type with FAQ count' })
  findAllForAppByType(@Param('type') type: FaqType, @Query() query: any) {
    query.status = DefaultStatus.ACTIVE;
    query.type = type;
    return this.faqCategoryService.findAll(query);
  }

  @Patch('admin/bulk-reorder')
  @ResponseMessage('DATA_002')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @ApiBearerAuth()
  @ApiOperation({ summary: '[ADMIN] Bulk reorder FAQ categories (for drag & drop)' })
  async bulkReorder(@Body() dto: BulkReorderFaqCategoryDto, @CurrentUser() user: IUser) {
    dto.updatedBy = user.id;
    await this.faqCategoryService.bulkReorder(dto.items, dto.updatedBy);
    return { data: {} };
  }
}
