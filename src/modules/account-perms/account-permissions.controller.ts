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
  Get,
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
import { PermissionType } from '../../shared/enums/permissions.enum';
import {
  MenuPermissionsDto,
  MenuPermissionsResponseDto,
} from './dto/menu-permissions-response.dto';
import { AccountPermissionListResponseDto } from './dto/account-permission-response.dto';
import { QueryAccountPermissionDto } from './dto/query-account-permission.dto';
import { UpdateAccountPermissionDto } from './dto/update-account-permission.dto';
import { IAccountPermissionsService } from './interfaces/account-permissions-service.interface';

@ApiTags('Account Permissions')
@Controller('account-permissions')
export class AccountPermissionsController {
  constructor(
    @Inject('IAccountPermissionsService')
    private readonly accountPermissionsService: IAccountPermissionsService,
  ) { }

  @Get()
  @ResponseMessage('DATA_004')
  @Serialize(MenuPermissionsResponseDto)
  @UseInterceptors(CacheInterceptor)
  @CacheKey('menu_permissions')
  @CacheTTL(300)
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'account_permission')
  @Throttle({ default: { limit: 50, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get menu permissions for account' })
  @ApiResponse({ status: 200, type: MenuPermissionsResponseDto })
  async getMenuPermissions(
    @Param('accountId') accountId: string,
    @Query() query: QueryAccountPermissionDto,
    @CurrentUser() user: IUser,
  ): Promise<PaginatedResult<MenuPermissionsDto>> {
    if (!query.accountId) {
      query.accountId = user.id;
    }
    return this.accountPermissionsService.findAll(query);
  }

  @Patch()
  @ResponseMessage('DATA_002')
  @Serialize(AccountPermissionListResponseDto)
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.ADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'account_permission')
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update account permission' })
  @ApiResponse({ status: 200, type: AccountPermissionListResponseDto })
  async update(
    @Body() updateDto: UpdateAccountPermissionDto[],
    @CurrentUser() user: IUser,
  ): Promise<UpdateAccountPermissionDto[]> {
    updateDto.forEach(item => {
      item.updatedBy = user.id;
      item.createdBy = user.id;
    });
    return this.accountPermissionsService.update(updateDto);
  }
}


