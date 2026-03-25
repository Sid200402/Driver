/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaginatedResult } from '../../core/interfaces/paginated-result.interface';
import { CacheService } from '../../core/services/cache.service';
import {
  QueryBuilderService,
  QueryConfig,
} from '../../core/services/query-builder.service';
import { MenuPermissionsDto } from './dto/menu-permissions-response.dto';
import { QueryAccountPermissionDto } from './dto/query-account-permission.dto';
import { UpdateAccountPermissionDto } from './dto/update-account-permission.dto';
import { AccountPermission } from './entities/account-perms.entity';
import { Menu } from './entities/menu.entity';
import { Permission } from './entities/permission.entity';
import { IAccountPermissionsService } from './interfaces/account-permissions-service.interface';

@Injectable()
export class AccountPermissionsService implements IAccountPermissionsService {
  private readonly queryConfig: QueryConfig<Menu> = {
    alias: 'menu',
    searchFields: ['name'],
    sortableFields: ['name', 'createdAt', 'updatedAt'],
    defaultSortField: 'createdAt',
    joins: [
      {
        relation: 'accountPermissions',
        alias: 'accountPermission',
        type: 'left',
      },
      {
        relation: 'accountPermission.permission',
        alias: 'permission',
        type: 'left',
      },
    ],
    customFilters: (qb, query: QueryAccountPermissionDto) => {
      if (query.status?.length) {
        qb.andWhere('menu.status IN (:...status)', {
          status: query.status,
        });
      }
    },
  };

  constructor(
    @InjectRepository(AccountPermission)
    private readonly accountPermissionRepository: Repository<AccountPermission>,
    @InjectRepository(Menu)
    private readonly menuRepository: Repository<Menu>,
    @InjectRepository(Permission)
    private readonly permissionRepository: Repository<Permission>,
    private readonly cacheService: CacheService,
    private readonly queryBuilderService: QueryBuilderService,
  ) { }

  async findAll(
    query: QueryAccountPermissionDto,
  ): Promise<PaginatedResult<MenuPermissionsDto>> {
    const cacheKey = `menu_permissions:${JSON.stringify(query)}`;
    const cached =
      await this.cacheService.get<PaginatedResult<MenuPermissionsDto>>(
        cacheKey,
      );

    if (cached) {
      return cached;
    }

    const { limit = 10, offset = 0, accountId } = query;
    const queryBuilder = this.menuRepository
      .createQueryBuilder('menu')
      .leftJoinAndSelect('menu.accountPermissions', 'accountPermission', accountId ? 'accountPermission.accountId = :accountId' : '1=1', { accountId })
      .leftJoinAndSelect('accountPermission.permission', 'permission')
      .select([
        'menu.id',
        'menu.name',
        'menu.title',
        'menu.description',
        'menu.status',
        'menu.createdAt',
        'menu.updatedAt',
        'accountPermission.id',
        'accountPermission.status',
        'accountPermission.permissionId',
        'accountPermission.accountId',
        'permission.id',
        'permission.name'
      ]);

    if (query.status?.length) {
      queryBuilder.andWhere('menu.status IN (:...status)', {
        status: query.status,
      });
    }

    if (query.search) {
      queryBuilder.andWhere('menu.name LIKE :search', {
        search: `%${query.search}%`
      });
    }

    const [data, total] = await queryBuilder
      .orderBy('menu.createdAt', 'DESC')
      .take(limit)
      .skip(offset)
      .getManyAndCount();

    const result = { data, total };

    const permissionsCacheKey = 'all_permissions';
    let allPermissions =
      await this.cacheService.get<Permission[]>(permissionsCacheKey);
    if (!allPermissions) {
      allPermissions = await this.permissionRepository.find();
      await this.cacheService.set(permissionsCacheKey, allPermissions, 3600);
    }

    const menuPermissions: MenuPermissionsDto[] = result.data.map(menu => {
      const existingPermissions = menu.accountPermissions || [];

      const permissions = allPermissions.map(permission => {
        const existing = existingPermissions.find(
          ap => ap.permissionId === permission.id,
        );
        return {
          id: existing?.id || null,
          permissionId: permission.id,
          name: permission.name,
          status: existing ? existing.status : false,
        };
      });

      return {
        id: menu.id,
        name: menu.name,
        title: menu.title,
        description: menu.description,
        status: menu.status,
        permissions,
      };
    });

    const response = {
      ...result,
      data: menuPermissions,
    };

    await this.cacheService.set(cacheKey, response, 300);
    return response;
  }

  async update(
    updateDto: UpdateAccountPermissionDto[],
  ): Promise<UpdateAccountPermissionDto[]> {
    await this.accountPermissionRepository.save(updateDto);
    await this.clearCache();
    return updateDto;
  }

  private async clearCache(): Promise<void> {
    const keys = await this.cacheService.getKeys('menu_permissions*');
    await Promise.all(keys.map(key => this.cacheService.del(key)));
  }
}


