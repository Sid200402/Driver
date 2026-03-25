/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Body, Controller, Get, Param, Patch, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { DefaultStatus } from '../../shared/enums/status.enum';
import { BannerCategoriesService } from './banner-categories.service';
import { CreateBannerCategoryDto } from './dto/create-banner-category.dto';
import { QueryBannerCategoryDto } from './dto/query-banner-category.dto';
import { UpdateBannerCategoryDto } from './dto/update-banner-category.dto';
import { RolesGuard } from 'src/core/guards/roles.guard';
import { Roles } from 'src/core/decorators';

@ApiTags('Banner Categories')
@Controller('banner-categories')
export class BannerCategoriesController {
  constructor(private readonly categoriesService: BannerCategoriesService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'STAFF')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create banner category' })
  create(@Body() createDto: CreateBannerCategoryDto, @Req() req: any) {
    createDto.createdBy = req.user.id;
    createDto.updatedBy = req.user.id;
    return this.categoriesService.create(createDto);
  }

  @Get()
  @ApiOperation({ summary: 'Get all banner categories' })
  findAll(@Query() query: QueryBannerCategoryDto) {
    return this.categoriesService.findAll(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get banner category by id' })
  findOne(@Param('id') id: string) {
    return this.categoriesService.findOne(id);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'STAFF')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update banner category' })
  update(@Param('id') id: string, @Body() updateDto: UpdateBannerCategoryDto, @Req() req: any) {
    updateDto.updatedBy = req.user.id;
    return this.categoriesService.update(id, updateDto);
  }

  @Patch(':id/status/:status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles('ADMIN', 'STAFF')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update banner category status' })
  status(@Param('id') id: string, @Param('status') status: DefaultStatus, @Req() req: any) {
    return this.categoriesService.status(id, status, req.user.id);
  }
}
