/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Body, Controller, Get, Param, Patch, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import { PermissionsGuard } from '../../core/guards/permissions.guard';
import { Roles } from '../../core/decorators/roles.decorator';
import { Permissions } from '../../core/decorators/permissions.decorator';
import { PermissionType } from '../../shared/enums/permissions.enum';
import { UserRoles } from '../../shared/enums/accouts.enum';
import { DefaultStatus } from '../../shared/enums/status.enum';
import { BannerType } from '../../shared/enums/banner.enum';
import { BannersService } from './banners.service';
import { CreateBannerDto } from './dto/create-banner.dto';
import { QueryBannerDto } from './dto/query-banner.dto';
import { UpdateBannerDto } from './dto/update-banner.dto';

@ApiTags('Banners')
@Controller('banners')
export class BannersController {
  constructor(private readonly bannersService: BannersService) { }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.CREATE, 'banners')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create banner' })
  create(@Body() createDto: CreateBannerDto, @Req() req: any) {
    createDto.createdBy = req.user.id;
    createDto.updatedBy = req.user.id;
    return this.bannersService.create(createDto);
  }

  @Get('driver-app')
  @ApiOperation({ summary: 'Get banners for driver app' })
  findDriverAppBanners(@Query() query: QueryBannerDto) {
    query.categoryType = BannerType.DRIVER_APP;
    return this.bannersService.findAll(query);
  }

  @Get('user-app')
  @ApiOperation({ summary: 'Get banners for user app' })
  findUserAppBanners(@Query() query: QueryBannerDto) {
    query.categoryType = BannerType.USER_APP;
    return this.bannersService.findAll(query);
  }

  @Get()
  @ApiOperation({ summary: 'Get all banners' })
  findAll(@Query() query: QueryBannerDto) {
    return this.bannersService.findAll(query);
  }

  @Get('category/:categoryId')
  @ApiOperation({ summary: 'Get banners by category' })
  findByCategory(@Param('categoryId') categoryId: string) {
    return this.bannersService.findByCategory(categoryId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get banner by id' })
  findOne(@Param('id') id: string) {
    return this.bannersService.findOne(id);
  }

  @Put(':id')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'banners')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update banner' })
  update(@Param('id') id: string, @Body() updateDto: UpdateBannerDto, @Req() req: any) {
    updateDto.updatedBy = req.user.id;
    return this.bannersService.update(id, updateDto);
  }

  @Patch(':id/status/:status')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'banners')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update banner status' })
  status(@Param('id') id: string, @Param('status') status: DefaultStatus, @Req() req: any) {
    return this.bannersService.status(id, status, req.user.id);
  }
}
