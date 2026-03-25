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
import {
  QueryBuilderService,

  QueryConfig,
} from '../../core/services/query-builder.service';
import { MESSAGE_CODES } from '../../shared/constants/message-codes';
import { MessageType } from '../../shared/enums/message-type.enum';
import { DefaultStatus } from '../../shared/enums/status.enum';
import { CustomException } from '../../shared/exceptions/custom.exception';
import { CreateCityDto } from './dto/create-city.dto';
import { QueryCityDto } from './dto/query-city.dto';
import { UpdateCityDto } from './dto/update-city.dto';
import { City } from './entities/city.entity';
import { ICityService } from './interfaces/city-service.interface';

@Injectable()
export class CityService implements ICityService {
  private readonly queryConfig: QueryConfig<City> = {
    alias: 'city',
    searchFields: ['name', 'code'],
    sortableFields: ['name', 'code', 'createdAt', 'updatedAt', 'status'],
    defaultSortField: 'name',
    customFilters: (qb, query: QueryCityDto) => {
      if (query.status) {
        qb.andWhere('city.status = :status', { status: query.status });
      }
      if (query.countryId) {
        qb.andWhere('city.countryId = :countryId', { countryId: query.countryId });
      }
      if (query.stateId) {
        qb.andWhere('city.stateId = :stateId', { stateId: query.stateId });
      }
    },
  };

  constructor(
    @InjectRepository(City)
    private readonly cityRepository: Repository<City>,
    private readonly cacheService: CacheService,
    private readonly queryBuilderService: QueryBuilderService,
  ) { }

  async create(createCityDto: CreateCityDto, createdBy?: string): Promise<City> {
    const existing = await this.cityRepository.findOne({
      where: { name: createCityDto.name, stateId: createCityDto.stateId },
    });
    if (existing) {
      throw new CustomException(
        MESSAGE_CODES.CITY_NAME_DUPLICATE,
        MessageType.ERROR,
        HttpStatus.CONFLICT,
      );
    }

    const city = this.cityRepository.create(createCityDto);
    if (createdBy) {
      city.createdBy = createdBy;
    }
    const saved = await this.cityRepository.save(city);
    await this.clearCityCache();
    return saved;
  }

  async findAll(query: QueryCityDto): Promise<PaginatedResult<City>> {
    const cacheKey = `city:${JSON.stringify(query)}`;
    const cached = await this.cacheService.get<PaginatedResult<City>>(cacheKey);

    if (cached) {
      return cached;
    }

    const { limit = 10, offset = 0 } = query;
    const queryBuilder = this.cityRepository
      .createQueryBuilder('city')
      .leftJoinAndSelect('city.state', 'state')
      .leftJoinAndSelect('city.country', 'country')
      .select([
        'city.id',
        'city.name',
        'city.code',
        'city.status',
        'city.createdAt',
        'city.updatedAt',
        'state.id',
        'state.name',
        'country.id',
        'country.name'
      ]);

    // Apply custom filters
    if (query.status) {
      queryBuilder.andWhere('city.status = :status', { status: query.status });
    }
    if (query.countryId) {
      queryBuilder.andWhere('city.countryId = :countryId', { countryId: query.countryId });
    }
    if (query.stateId) {
      queryBuilder.andWhere('city.stateId = :stateId', { stateId: query.stateId });
    }
    if (query.search) {
      queryBuilder.andWhere(
        new Brackets((qb) => {
          qb.where('LOWER(city.name) LIKE LOWER(:search)', { search: `%${query.search}%` })
            .orWhere('LOWER(city.code) LIKE LOWER(:search)', { search: `%${query.search}%` });
        })
      );
    }

    const [data, total] = await queryBuilder
      .orderBy('city.name', 'ASC')
      .take(limit)
      .skip(offset)
      .getManyAndCount();

    const result = { data, total };
    await this.cacheService.set(cacheKey, result, 300);
    return result;
  }

  async findOne(id: string): Promise<City> {
    const cacheKey = `city:${id}`;
    const cached = await this.cacheService.get<City>(cacheKey);
    if (cached) {
      return cached;
    }

    const city = await this.cityRepository.findOne({
      where: { id },
      relations: ['country', 'state'],
    });
    if (!city) {
      throw new CustomException(
        MESSAGE_CODES.CITY_NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    await this.cacheService.set(cacheKey, city, 300);
    return city;
  }

  async update(id: string, updateCityDto: UpdateCityDto, updatedBy?: string): Promise<City> {
    const city = await this.cityRepository.findOne({ where: { id } });
    if (!city) {
      throw new CustomException(
        MESSAGE_CODES.CITY_NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    if (updateCityDto.name && updateCityDto.name !== city.name) {
      const existing = await this.cityRepository.findOne({
        where: { name: updateCityDto.name, stateId: city.stateId },
      });
      if (existing && existing.id !== id) {
        throw new CustomException(
          MESSAGE_CODES.CITY_NAME_DUPLICATE,
          MessageType.ERROR,
          HttpStatus.CONFLICT,
        );
      }
    }

    Object.assign(city, updateCityDto);
    if (updatedBy) {
      city.updatedBy = updatedBy;
    }
    const updated = await this.cityRepository.save(city);
    await this.clearCityCache(id);
    return updated;
  }

  async status(
    id: string,
    status: DefaultStatus,
    updatedBy: string,
  ): Promise<City> {
    const city = await this.cityRepository.findOne({ where: { id } });
    if (!city) {
      throw new CustomException(
        MESSAGE_CODES.CITY_NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    city.status = status;
    if (updatedBy) {
      city.updatedBy = updatedBy;
    }
    const updated = await this.cityRepository.save(city);
    await this.clearCityCache(id);
    return updated;
  }

  private async clearCityCache(cityId?: string): Promise<void> {
    const patterns: string[] = ['city:*'];
    if (cityId) {
      patterns.push(`city:${cityId}`);
    }

    for (const pattern of patterns) {
      const keys: string[] = await this.cacheService.getKeys(pattern);
      for (const key of keys) {
        await this.cacheService.del(key);
      }
    }
  }
}


