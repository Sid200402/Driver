/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaginatedResult } from '../../core/interfaces/paginated-result.interface';
import { CacheService } from '../../core/services/cache.service';
import {
  QueryBuilderService,
  QueryConfig,
} from '../../core/services/query-builder.service';
import { MESSAGE_CODES } from '../../shared/constants/message-codes';
import { MessageType } from '../../shared/enums/message-type.enum';
import { DefaultStatus } from '../../shared/enums/status.enum';
import { CustomException } from '../../shared/exceptions/custom.exception';
import { AccountPermission } from '../account-perms/entities/account-perms.entity';
import { Menu } from '../account-perms/entities/menu.entity';
import { Permission } from '../account-perms/entities/permission.entity';
import { StaffDetail } from '../staff-details/entities/staff-detail.entity';
import { CreateDesignationDto } from './dto/create-designation.dto';
import { QueryDesignationDto } from './dto/query-designation.dto';
import { UpdateDesignationDto } from './dto/update-designation.dto';
import { UpdateDesignationPermissionsDto } from './dto/designation-permission.dto';
import { Designation } from './entities/designation.entity';
import { DesignationPermission } from './entities/designation-permission.entity';
import { IDesignationsService } from './interfaces/designations-service.interface';

@Injectable()
export class DesignationsService implements IDesignationsService {
  private readonly queryConfig: QueryConfig<Designation> = {
    alias: 'designation',
    searchFields: ['name', 'description'],
    sortableFields: ['name', 'priority', 'createdAt', 'updatedAt', 'status'],
    defaultSortField: 'createdAt',
    customFilters: (qb, query: QueryDesignationDto) => {
      if (query.status?.length) {
        qb.andWhere('designation.status IN (:...status)', {
          status: query.status,
        });
      }
    },
  };

  constructor(
    @InjectRepository(Designation)
    private readonly designationRepository: Repository<Designation>,
    @InjectRepository(DesignationPermission)
    private readonly designationPermissionRepository: Repository<DesignationPermission>,
    @InjectRepository(StaffDetail)
    private readonly staffDetailRepository: Repository<StaffDetail>,
    @InjectRepository(AccountPermission)
    private readonly accountPermissionRepository: Repository<AccountPermission>,
    @InjectRepository(Menu)
    private readonly menuRepository: Repository<Menu>,
    @InjectRepository(Permission)
    private readonly permissionRepository: Repository<Permission>,
    private readonly cacheService: CacheService,
    private readonly queryBuilderService: QueryBuilderService,
  ) {}

  async create(
    createDesignationDto: CreateDesignationDto,
  ): Promise<Designation> {
    const existingDesignation = await this.designationRepository.findOne({
      where: {
        name: createDesignationDto.name,

      },
    });
    if (existingDesignation) {
      throw new CustomException(
        MESSAGE_CODES.DESIGNATION_NAME_DUPLICATE,
        MessageType.ERROR,
        HttpStatus.CONFLICT,
      );
    }

    const designation = this.designationRepository.create(createDesignationDto);
    const savedDesignation = await this.designationRepository.save(designation);
    
    // Auto-create menu permissions with status=false
    await this.createDefaultPermissions(savedDesignation.id, createDesignationDto.createdBy || 'system');
    
    await this.clearDesignationCache();
    return savedDesignation;
  }

  async findAll(
    query: QueryDesignationDto,
  ): Promise<PaginatedResult<Designation>> {
    const cacheKey = `designation:${JSON.stringify(query)}`;
    const cached =
      await this.cacheService.get<PaginatedResult<Designation>>(cacheKey);

    if (cached) {
      return cached;
    }

    const { limit = 10, offset = 0 } = query;
    const queryBuilder = this.queryBuilderService.buildQuery(
      this.designationRepository,
      query,
      this.queryConfig,
    );

    // Add relations to include permissions
    queryBuilder
      .leftJoinAndSelect('designation.designationPermissions', 'designationPermissions')
      .leftJoinAndSelect('designationPermissions.menu', 'menu')
      .leftJoinAndSelect('designationPermissions.permission', 'permission');

    const result = await this.queryBuilderService.paginate(
      queryBuilder,
      offset,
      limit,
    );
    await this.cacheService.set(cacheKey, result, 300);

    return result;
  }

  async findOne(id: string): Promise<Designation> {
    const cacheKey = `designation:${id}`;
    const cachedDesignation =
      await this.cacheService.get<Designation>(cacheKey);
    if (cachedDesignation) {
      return cachedDesignation;
    }

    const designation = await this.designationRepository.findOne({
      where: { id },
      relations: ['designationPermissions', 'designationPermissions.menu', 'designationPermissions.permission'],
    });
    if (!designation) {
      throw new CustomException(
        MESSAGE_CODES.DESIGNATION_NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    await this.cacheService.set(cacheKey, designation, 300);
    return designation;
  }

  async getDesignationPermissions(designationId: string): Promise<DesignationPermission[]> {
    return this.designationPermissionRepository.find({
      where: { designationId },
      relations: ['menu', 'permission'],
      order: { menu: { name: 'ASC' }, permission: { name: 'ASC' } }
    });
  }

  async updateDesignationPermissions(
    designationId: string,
    dto: UpdateDesignationPermissionsDto,
  ): Promise<{ updated: number; staffUpdated: number }> {
    const designation = await this.designationRepository.findOne({ where: { id: designationId } });
    if (!designation) {
      throw new CustomException(
        MESSAGE_CODES.DESIGNATION_NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }


    for (const perm of dto.permissions) {
      await this.designationPermissionRepository.update(
        { designationId, menuId: perm.menuId, permissionId: perm.permissionId },
        { status: perm.status, updatedBy: dto.updatedBy }
      );
    }


    const staffUpdated = await this.syncStaffPermissions(designationId, dto.updatedBy || 'system');

    await this.clearDesignationCache(designationId);
    return { updated: dto.permissions.length, staffUpdated };
  }

  async updateAllDesignationPermissions(
    designationId: string,
    status: boolean,
    updatedBy: string,
  ): Promise<{ updated: number; staffUpdated: number }> {
    const designation = await this.designationRepository.findOne({ where: { id: designationId } });
    if (!designation) {
      throw new CustomException(
        MESSAGE_CODES.DESIGNATION_NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    // Update all permissions for this designation
    const result = await this.designationPermissionRepository.update(
      { designationId },
      { status, updatedBy }
    );

    // Auto-update all staff with this designation
    const staffUpdated = await this.syncStaffPermissions(designationId, updatedBy);

    await this.clearDesignationCache(designationId);
    return { updated: result.affected || 0, staffUpdated };
  }

  async syncStaffPermissions(designationId: string, updatedBy: string): Promise<number> {
    const staffList = await this.staffDetailRepository.find({
      where: { designationId },
      select: ['accountId'],
    });

    if (staffList.length === 0) return 0;

    const designationPermissions = await this.designationPermissionRepository.find({
      where: { designationId, status: true },
    });

    for (const staff of staffList) {
      await this.accountPermissionRepository.delete({ accountId: staff.accountId });

      const accountPermissions = designationPermissions.map(dp =>
        this.accountPermissionRepository.create({
          accountId: staff.accountId,
          menuId: dp.menuId,
          permissionId: dp.permissionId,
          status: dp.status,
          createdBy: updatedBy,
        })
      );

      if (accountPermissions.length > 0) {
        await this.accountPermissionRepository.save(accountPermissions);
      }
    }

    const cacheKeys = await this.cacheService.getKeys('menu_permissions*');
    await Promise.all(cacheKeys.map(key => this.cacheService.del(key)));

    return staffList.length;
  }

  async update(
    id: string,
    updateDesignationDto: UpdateDesignationDto,
  ): Promise<Designation> {
    const designation = await this.designationRepository.findOne({
      where: { id },
    });
    if (!designation) {
      throw new CustomException(
        MESSAGE_CODES.DESIGNATION_NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    if (
      updateDesignationDto.name &&
      updateDesignationDto.name !== designation.name
    ) {
      const existingDesignation = await this.designationRepository.findOne({
        where: {
          name: updateDesignationDto.name,

        },
      });
      if (existingDesignation && existingDesignation.id !== id) {
        throw new CustomException(
          MESSAGE_CODES.DESIGNATION_NAME_DUPLICATE,
          MessageType.ERROR,
          HttpStatus.CONFLICT,
        );
      }
    }

    Object.assign(designation, updateDesignationDto);
    const updatedDesignation =
      await this.designationRepository.save(designation);
    await this.clearDesignationCache(id);
    return updatedDesignation;
  }

  async status(
    id: string,
    status: DefaultStatus,
    updatedBy: string,
  ): Promise<Designation> {
    const designation = await this.designationRepository.findOne({
      where: { id },
    });
    if (!designation) {
      throw new CustomException(
        MESSAGE_CODES.DESIGNATION_NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    designation.status = status;
    designation.updatedBy = updatedBy;
    const updatedDesignation =
      await this.designationRepository.save(designation);
    await this.clearDesignationCache(id);
    return updatedDesignation;
  }

  private async clearDesignationCache(
    designationId?: string,
  ): Promise<void> {
    const patterns: string[] = ['designations:list:*'];

    if (designationId) {
      patterns.push(`designation:${designationId}`);
    }

    for (const pattern of patterns) {
      const keys: string[] = await this.cacheService.getKeys(pattern);
      for (const key of keys) {
        await this.cacheService.del(key);
      }
    }
  }

  private async createDefaultPermissions(designationId: string, createdBy: string): Promise<void> {
    // Get all active menus and permissions
    const menus = await this.menuRepository.find({ where: { status: DefaultStatus.ACTIVE } });
    const permissions = await this.permissionRepository.find();

    if (menus.length === 0 || permissions.length === 0) {
      return;
    }

    // Create all menu-permission combinations with status=false
    const designationPermissions: DesignationPermission[] = [];
    for (const menu of menus) {
      for (const permission of permissions) {
        designationPermissions.push(
          this.designationPermissionRepository.create({
            designationId,
            menuId: menu.id,
            permissionId: permission.id,
            status: false, // Default to false
            createdBy,
          })
        );
      }
    }

    if (designationPermissions.length > 0) {
      await this.designationPermissionRepository.save(designationPermissions);
    }
  }
}


