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
import { CustomException } from '../../shared/exceptions/custom.exception';
import { AccountPermission } from '../account-perms/entities/account-perms.entity';
import { Account } from '../account/entities/account.entity';
import { DesignationsService } from '../designations/designations.service';
import { QueryStaffDetailDto } from './dto/query-staff-detail.dto';
import { UpdateStaffDetailDto } from './dto/update-staff-detail.dto';
import { StaffDetail } from './entities/staff-detail.entity';
import { IStaffDetailsService } from './interfaces/staff-details-service.interface';

@Injectable()
export class StaffDetailsService implements IStaffDetailsService {
  private readonly queryConfig: QueryConfig<StaffDetail> = {
    alias: 'staffDetail',
    searchFields: [
      'firstName',
      'middleName',
      'lastName',
      'email',
      'phone',
      'employeeId',
    ],
    sortableFields: [
      'firstName',
      'lastName',
      'email',
      'employeeId',
      'joiningDate',
      'createdAt',
      'updatedAt',
    ],
    defaultSortField: 'createdAt',
    customFilters: (qb, query: QueryStaffDetailDto) => {
      if (query.gender?.length) {
        qb.andWhere('staffDetail.gender IN (:...gender)', {
          gender: query.gender,
        });
      }
      if (query.designationId?.length) {
        qb.andWhere('staffDetail.designationId IN (:...designationId)', {
          designationId: query.designationId,
        });
      }
    },
  };

  constructor(
    @InjectRepository(StaffDetail)
    private readonly staffDetailRepository: Repository<StaffDetail>,
    @InjectRepository(Account)
    private readonly accountRepository: Repository<Account>,
    @InjectRepository(AccountPermission)
    private readonly accountPermissionRepository: Repository<AccountPermission>,
    private readonly designationsService: DesignationsService,
    private readonly cacheService: CacheService,
    private readonly queryBuilderService: QueryBuilderService,
  ) {}

  async findAll(
    query: QueryStaffDetailDto,
  ): Promise<PaginatedResult<StaffDetail>> {
    const cacheKey = `staffDetail:${JSON.stringify(query)}`;
    const cached =
      await this.cacheService.get<PaginatedResult<StaffDetail>>(cacheKey);

    if (cached) {
      return cached;
    }

    const { limit = 10, offset = 0 } = query;
    const queryBuilder = this.queryBuilderService.buildQuery(
      this.staffDetailRepository,
      query,
      this.queryConfig,
    );
    queryBuilder.leftJoinAndSelect('staffDetail.designation', 'designation');
    queryBuilder.leftJoinAndSelect('staffDetail.account', 'account');
    
    // Filter only STAFF role
    queryBuilder.andWhere('account.roles = :role', { role: 'STAFF' });

    const result = await this.queryBuilderService.paginate(
      queryBuilder,
      offset,
      limit,
    );
    await this.cacheService.set(cacheKey, result, 300);

    return result;
  }

  async findOne(id: string): Promise<StaffDetail> {
    const staffDetail = await this.staffDetailRepository.findOne({
      where: [{ id }, { accountId: id }],
      relations: ['account', 'designation'],
    });
    if (!staffDetail) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }
    return staffDetail;
  }

  async update(
    id: string,
    updateStaffDetailDto: UpdateStaffDetailDto,
  ): Promise<StaffDetail> {
    const staffDetail = await this.staffDetailRepository.findOne({
      where: { id },
    });
    if (!staffDetail) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    const oldDesignationId = staffDetail.designationId;
    Object.assign(staffDetail, updateStaffDetailDto);
    const updatedStaffDetail =
      await this.staffDetailRepository.save(staffDetail);

    // Auto-assign permissions if designation changed
    if (updateStaffDetailDto.designationId && updateStaffDetailDto.designationId !== oldDesignationId) {
      await this.assignDesignationPermissions(staffDetail.accountId, updateStaffDetailDto.designationId);
    }

    await this.clearStaffDetailCache(id);
    return updatedStaffDetail;
  }

  private async assignDesignationPermissions(accountId: string, designationId: string): Promise<void> {
    // Get designation permissions
    const designationPermissions = await this.designationsService.getDesignationPermissions(designationId);

    // Delete existing permissions
    await this.accountPermissionRepository.delete({ accountId });

    // Create new permissions from designation template
    const accountPermissions = designationPermissions.map(dp => 
      this.accountPermissionRepository.create({
        accountId,
        menuId: dp.menuId,
        permissionId: dp.permissionId,
        status: dp.status,
      })
    );

    if (accountPermissions.length > 0) {
      await this.accountPermissionRepository.save(accountPermissions);
    }
  }

  private async clearStaffDetailCache(staffDetailId?: string): Promise<void> {
    const patterns: string[] = ['staffDetail:*'];

    if (staffDetailId) {
      patterns.push(`staffDetail:${staffDetailId}`);
    }

    for (const pattern of patterns) {
      const keys: string[] = await this.cacheService.getKeys(pattern);
      for (const key of keys) {
        await this.cacheService.del(key);
      }
    }
  }

  async updateStatus(id: string, status: string, updatedBy: string): Promise<StaffDetail> {
    const staffDetail = await this.staffDetailRepository.findOne({
      where: { id },
      relations: ['account'],
    });
    if (!staffDetail) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    staffDetail.account.status = status as any;
    staffDetail.updatedBy = updatedBy;
    await this.staffDetailRepository.manager.save(staffDetail.account);
    await this.clearStaffDetailCache(id);
    return staffDetail;
  }

  async remove(id: string): Promise<void> {
    const staffDetail = await this.staffDetailRepository.findOne({
      where: { id },
      relations: ['account'],
    });
    if (!staffDetail) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    await this.accountPermissionRepository.delete({ accountId: staffDetail.accountId });
    await this.staffDetailRepository.delete({ id });
    await this.accountRepository.delete({ id: staffDetail.accountId });
    await this.clearStaffDetailCache(id);
  }
}


