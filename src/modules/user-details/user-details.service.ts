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
import { QueryUserDetailDto } from './dto/query-user-detail.dto';
import { UpdateUserDetailDto } from './dto/update-user-detail.dto';
import { UserDetail } from './entities/user-detail.entity';
import { IUserDetailsService } from './interfaces/user-details-service.interface';

@Injectable()
export class UserDetailsService implements IUserDetailsService {
  constructor(
    @InjectRepository(UserDetail)
    private readonly userDetailRepository: Repository<UserDetail>,
    private readonly cacheService: CacheService,
  ) {}

  async findOne(id: string): Promise<UserDetail> {
    const cacheKey = `userDetail:${id}`;
    const cached = await this.cacheService.get<UserDetail>(cacheKey);

    if (cached) {
      return cached;
    }

    const userDetail = await this.userDetailRepository.findOne({
      where: [{ accountId: id }, { id }],
      relations: ['account', 'city'],
    });
    if (!userDetail) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    await this.cacheService.set(cacheKey, userDetail, 300);
    return userDetail;
  }

  async update(
    id: string,
    updateUserDetailDto: UpdateUserDetailDto,
  ): Promise<UserDetail> {
    const userDetail = await this.userDetailRepository.findOne({
      where: [{ accountId: id }, { id }],
    });
    if (!userDetail) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    Object.assign(userDetail, updateUserDetailDto);
    const updatedUserDetail = await this.userDetailRepository.save(userDetail);
    await this.clearUserDetailCache(id);
    return updatedUserDetail;
  }

  private async clearUserDetailCache(userDetailId?: string): Promise<void> {
    const patterns: string[] = ['userDetail:*'];

    if (userDetailId) {
      patterns.push(`userDetail:${userDetailId}`);
    }

    for (const pattern of patterns) {
      const keys: string[] = await this.cacheService.getKeys(pattern);
      for (const key of keys) {
        await this.cacheService.del(key);
      }
    }
  }
}


