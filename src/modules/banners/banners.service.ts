/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Brackets } from 'typeorm';
import { PaginatedResult } from '../../core/interfaces/paginated-result.interface';
import { CacheService } from '../../core/services/cache.service';
import { MESSAGE_CODES } from '../../shared/constants/message-codes';
import { MessageType } from '../../shared/enums/message-type.enum';
import { DefaultStatus } from '../../shared/enums/status.enum';
import { CustomException } from '../../shared/exceptions/custom.exception';
import { CreateBannerDto } from './dto/create-banner.dto';
import { QueryBannerDto } from './dto/query-banner.dto';
import { UpdateBannerDto } from './dto/update-banner.dto';
import { Banner } from './entities/banner.entity';
import { IBannersService } from './interfaces/banners-service.interface';

@Injectable()
export class BannersService implements IBannersService {
  constructor(
    @InjectRepository(Banner)
    private readonly bannerRepository: Repository<Banner>,
    private readonly cacheService: CacheService,
  ) {}

  async create(createDto: CreateBannerDto): Promise<Banner> {
    const banner = this.bannerRepository.create(createDto);
    const saved = await this.bannerRepository.save(banner);
    await this.clearCache();
    return saved;
  }

  async findAll(query: QueryBannerDto): Promise<PaginatedResult<Banner>> {
    const cacheKey = `banners:list:${JSON.stringify(query)}`;
    const cached = await this.cacheService.get<PaginatedResult<Banner>>(cacheKey);
    if (cached) return cached;
    
    const qb = this.bannerRepository
      .createQueryBuilder('banner')
      .leftJoinAndSelect('banner.category', 'category');

    if (query.keyword) {
      qb.andWhere('banner.title LIKE :search', { search: `%${query.keyword}%` });
    }

    if (query.status?.length) {
      qb.andWhere('banner.status IN (:...status)', { status: query.status });
    }

    if (query.categoryId) {
      qb.andWhere('banner.categoryId = :categoryId', { categoryId: query.categoryId });
    }

    if (query.categoryType) {
      qb.andWhere('category.title = :categoryType', { categoryType: query.categoryType })
        .andWhere('category.status = :categoryStatus', { categoryStatus: DefaultStatus.ACTIVE });
    }

    const [data, total] = await qb
      .orderBy('banner.createdAt', 'DESC')
      .take(query.limit)
      .skip(query.offset)
      .getManyAndCount();

    const result = { data, total };
    await this.cacheService.set(cacheKey, result, 180);
    return result;
  }

  async findOne(id: string): Promise<Banner> {
    const cacheKey = `banner:${id}`;
    const cached = await this.cacheService.get<Banner>(cacheKey);
    if (cached) return cached;

    const banner = await this.bannerRepository.findOne({
      where: { id },
      relations: ['category'],
    });
    if (!banner) {
      throw new CustomException(
        MESSAGE_CODES.BANNER_NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    await this.cacheService.set(cacheKey, banner, 300);
    return banner;
  }

  async findByCategory(categoryId: string): Promise<Banner[]> {
    const cacheKey = `banners:category:${categoryId}`;
    const cached = await this.cacheService.get<Banner[]>(cacheKey);
    if (cached) return cached;

    const banners = await this.bannerRepository.find({
      where: { categoryId, status: DefaultStatus.ACTIVE },
      order: { createdAt: 'DESC' },
    });

    await this.cacheService.set(cacheKey, banners, 300);
    return banners;
  }

  async update(id: string, updateDto: UpdateBannerDto): Promise<Banner> {
    const banner = await this.bannerRepository.findOne({ where: { id } });
    if (!banner) {
      throw new CustomException(
        MESSAGE_CODES.BANNER_NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    Object.assign(banner, updateDto);
    const updated = await this.bannerRepository.save(banner);
    await this.clearCache(id);
    return updated;
  }

  async status(id: string, status: DefaultStatus, updatedBy: string): Promise<Banner> {
    const banner = await this.bannerRepository.findOne({ where: { id } });
    if (!banner) {
      throw new CustomException(
        MESSAGE_CODES.BANNER_NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    banner.status = status;
    banner.updatedBy = updatedBy;
    const updated = await this.bannerRepository.save(banner);
    await this.clearCache(id);
    return updated;
  }

  private async clearCache(id?: string): Promise<void> {
    const patterns = ['banners:list:*', 'banners:category:*'];
    if (id) patterns.push(`banner:${id}`);

    for (const pattern of patterns) {
      const keys = await this.cacheService.getKeys(pattern);
      for (const key of keys) {
        await this.cacheService.del(key);
      }
    }
  }
}
