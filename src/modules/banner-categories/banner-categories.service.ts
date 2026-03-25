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
import { MESSAGE_CODES } from '../../shared/constants/message-codes';
import { MessageType } from '../../shared/enums/message-type.enum';
import { DefaultStatus } from '../../shared/enums/status.enum';
import { CustomException } from '../../shared/exceptions/custom.exception';
import { CreateBannerCategoryDto } from './dto/create-banner-category.dto';
import { QueryBannerCategoryDto } from './dto/query-banner-category.dto';
import { UpdateBannerCategoryDto } from './dto/update-banner-category.dto';
import { BannerCategory } from './entities/banner-category.entity';
import { IBannerCategoriesService } from './interfaces/banner-categories-service.interface';

@Injectable()
export class BannerCategoriesService implements IBannerCategoriesService {
  constructor(
    @InjectRepository(BannerCategory)
    private readonly categoryRepository: Repository<BannerCategory>,
    private readonly cacheService: CacheService,
  ) {}

  async create(createDto: CreateBannerCategoryDto): Promise<BannerCategory> {
    const category = this.categoryRepository.create(createDto);
    const saved = await this.categoryRepository.save(category);
    await this.clearCache();
    return saved;
  }

  async findAll(query: QueryBannerCategoryDto): Promise<PaginatedResult<BannerCategory>> {
    const cacheKey = `banner-categories:list:${JSON.stringify(query)}`;
    const cached = await this.cacheService.get<PaginatedResult<BannerCategory>>(cacheKey);
    if (cached) return cached;

    const { limit = 10, offset = 0 } = query;
    const qb = this.categoryRepository.createQueryBuilder('category');

    if (query.keyword) {
      qb.andWhere('category.title LIKE :search', { search: `%${query.keyword}%` });
    }

    if (query.status?.length) {
      qb.andWhere('category.status IN (:...status)', { status: query.status });
    }

    const [data, total] = await qb
      .orderBy('category.createdAt', 'DESC')
      .take(limit)
      .skip(offset)
      .getManyAndCount();

    const result = { data, total };
    await this.cacheService.set(cacheKey, result, 180);
    return result;
  }

  async findOne(id: string): Promise<BannerCategory> {
    const cacheKey = `banner-category:${id}`;
    const cached = await this.cacheService.get<BannerCategory>(cacheKey);
    if (cached) return cached;

    const category = await this.categoryRepository.findOne({ where: { id } });
    if (!category) {
      throw new CustomException(
        MESSAGE_CODES.BANNER_CATEGORY_NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    await this.cacheService.set(cacheKey, category, 300);
    return category;
  }

  async update(id: string, updateDto: UpdateBannerCategoryDto): Promise<BannerCategory> {
    const category = await this.categoryRepository.findOne({ where: { id } });
    if (!category) {
      throw new CustomException(
        MESSAGE_CODES.BANNER_CATEGORY_NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    Object.assign(category, updateDto);
    const updated = await this.categoryRepository.save(category);
    await this.clearCache(id);
    return updated;
  }

  async status(id: string, status: DefaultStatus, updatedBy: string): Promise<BannerCategory> {
    const category = await this.categoryRepository.findOne({ where: { id } });
    if (!category) {
      throw new CustomException(
        MESSAGE_CODES.BANNER_CATEGORY_NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    category.status = status;
    category.updatedBy = updatedBy;
    const updated = await this.categoryRepository.save(category);
    await this.clearCache(id);
    return updated;
  }

  private async clearCache(id?: string): Promise<void> {
    const patterns = ['banner-categories:list:*'];
    if (id) patterns.push(`banner-category:${id}`);

    for (const pattern of patterns) {
      const keys = await this.cacheService.getKeys(pattern);
      for (const key of keys) {
        await this.cacheService.del(key);
      }
    }
  }
}
