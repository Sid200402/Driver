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
  Inject,
  Param,
  Patch,
  Post,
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
import { PermissionType } from '../../shared/enums/permissions.enum';
import { DefaultStatus } from '../../shared/enums/status.enum';
import { CreateMenuDto } from './dto/create-menu.dto';
import { MenuListResponseDto, MenuResponseDto } from './dto/menu-response.dto';
import { QueryMenuDto } from './dto/query-menu.dto';
import { UpdateMenuDto } from './dto/update-menu.dto';
import { Menu } from './entities/menu.entity';
import { IMenuService } from './interfaces/menu-service.interface';

@ApiTags('Menu')
@Controller('menu')
@UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
@Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
export class MenuController {
  constructor(
    @Inject('IMenuService') private readonly menuService: IMenuService,
  ) { }

  @Post()
  @ResponseMessage('DATA_001')
  @Serialize(MenuResponseDto)
  @Permissions(PermissionType.CREATE, 'menu')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create menu' })
  @ApiResponse({ status: 201, type: MenuResponseDto })
  create(@Body() createDto: CreateMenuDto, @CurrentUser() user: IUser) {
    createDto.createdBy = user.id;
    createDto.updatedBy = user.id;
    return this.menuService.create(createDto);
  }

  @Get('list')
  @ResponseMessage('DATA_004')
  @Serialize(MenuListResponseDto)
  @UseInterceptors(CacheInterceptor)
  @CacheKey('menus_list')
  @CacheTTL(120)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'menu')
  @Throttle({ default: { limit: 50, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all menus' })
  @ApiResponse({ status: 200, type: MenuListResponseDto })
  findAll(@Query() query: QueryMenuDto): Promise<PaginatedResult<Menu>> {
    return this.menuService.findAll(query);
  }

  @Patch(':id')
  @ResponseMessage('DATA_002')
  @Serialize(EmptyResponseDto)
  @Permissions(PermissionType.UPDATE, 'menu')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update menu' })
  @ApiResponse({ status: 200, type: EmptyResponseDto })
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdateMenuDto,
    @CurrentUser() user: IUser,
  ): Promise<{ data: Record<string, never> }> {
    updateDto.updatedBy = user.id;
    await this.menuService.update(id, updateDto);
    return { data: {} };
  }

  @Patch(':id/:status')
  @ResponseMessage('DATA_002')
  @Serialize(EmptyResponseDto)
  @Permissions(PermissionType.UPDATE, 'menu')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update menu status' })
  @ApiResponse({ status: 200, type: EmptyResponseDto })
  async status(
    @Param('id') id: string,
    @Param('status') status: DefaultStatus,
    @CurrentUser() user: IUser,
  ): Promise<{ data: Record<string, never> }> {
    await this.menuService.status(id, status, user.id);
    return { data: {} };
  }

  @Patch('bulk-status')
  @ResponseMessage('DATA_002')
  @Serialize(EmptyResponseDto)
  @Permissions(PermissionType.UPDATE, 'menu')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Bulk update menu status' })
  @ApiResponse({ status: 200, type: EmptyResponseDto })
  async bulkStatus(
    @Body() body: { ids: string[]; status: DefaultStatus },
    @CurrentUser() user: IUser,
  ): Promise<{ data: Record<string, never> }> {
    await this.menuService.bulkStatus(body.ids, body.status, user.id);
    return { data: {} };
  }

  @Delete(':id')
  @ResponseMessage('DATA_003')
  @Serialize(EmptyResponseDto)
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Permissions(PermissionType.DELETE, 'menu')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete menu' })
  @ApiResponse({ status: 200, type: EmptyResponseDto })
  async remove(
    @Param('id') id: string,
    @CurrentUser() user: IUser,
  ): Promise<{ data: Record<string, never> }> {
    await this.menuService.status(id, DefaultStatus.DELETED, user.id);
    return { data: {} };
  }
}


