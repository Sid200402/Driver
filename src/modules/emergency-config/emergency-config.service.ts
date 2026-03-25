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
import { CreateEmergencyConfigDto } from './dto/create-emergency-config.dto';
import { QueryEmergencyConfigDto } from './dto/query-emergency-config.dto';
import { UpdateEmergencyConfigDto } from './dto/update-emergency-config.dto';
import { EmergencyConfig } from './entities/emergency-config.entity';
import { IEmergencyConfigService } from './interfaces/emergency-config-service.interface';

@Injectable()
export class EmergencyConfigService implements IEmergencyConfigService {
  private readonly queryConfig: QueryConfig<EmergencyConfig> = {
    alias: 'emergency',
    searchFields: ['message', 'contactEmail'],
    sortableFields: ['createdAt', 'updatedAt', 'status', 'isEnabled'],
    defaultSortField: 'createdAt',
    customFilters: (qb, query: QueryEmergencyConfigDto) => {
      if (query.status?.length) {
        qb.andWhere('emergency.status IN (:...status)', {
          status: query.status,
        });
      }
    },
  };

  constructor(
    @InjectRepository(EmergencyConfig)
    private readonly emergencyRepository: Repository<EmergencyConfig>,
    private readonly cacheService: CacheService,
    private readonly queryBuilderService: QueryBuilderService,
  ) {}

  async create(createEmergencyConfigDto: CreateEmergencyConfigDto): Promise<EmergencyConfig> {
    const emergency = this.emergencyRepository.create(createEmergencyConfigDto);
    const savedEmergency = await this.emergencyRepository.save(emergency);
    await this.clearEmergencyCache();
    return savedEmergency;
  }

  async findAll(query: QueryEmergencyConfigDto): Promise<PaginatedResult<EmergencyConfig>> {
    const cacheKey = `emergency_configs:${JSON.stringify(query)}`;
    const cached =
      await this.cacheService.get<PaginatedResult<EmergencyConfig>>(cacheKey);

    if (cached) {
      return cached;
    }

    const { limit = 10, offset = 0 } = query;
    const queryBuilder = this.queryBuilderService.buildQuery(
      this.emergencyRepository,
      query,
      this.queryConfig,
    );

    const result = await this.queryBuilderService.paginate(
      queryBuilder,
      limit,
      limit,
    );
    await this.cacheService.set(cacheKey, result, 300);

    return result;
  }

  async findOne(id: string): Promise<EmergencyConfig> {
    const cacheKey = `emergency_config:${id}`;
    const cachedEmergency = await this.cacheService.get<EmergencyConfig>(cacheKey);
    if (cachedEmergency) {
      return cachedEmergency;
    }

    const emergency = await this.emergencyRepository.findOne({
      where: { id },
    });
    if (!emergency) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    await this.cacheService.set(cacheKey, emergency, 300);
    return emergency;
  }

  async update(
    id: string,
    updateEmergencyConfigDto: UpdateEmergencyConfigDto,
  ): Promise<EmergencyConfig> {
    const emergency = await this.emergencyRepository.findOne({
      where: { id },
    });
    if (!emergency) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    Object.assign(emergency, updateEmergencyConfigDto);
    const updatedEmergency = await this.emergencyRepository.save(emergency);
    await this.clearEmergencyCache(id);
    return updatedEmergency;
  }

  async status(
    id: string,
    status: DefaultStatus,
    updatedBy: string,
  ): Promise<EmergencyConfig> {
    const emergency = await this.emergencyRepository.findOne({
      where: { id },
    });
    if (!emergency) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    emergency.status = status;
    emergency.updatedBy = updatedBy;
    const updatedEmergency = await this.emergencyRepository.save(emergency);
    await this.clearEmergencyCache(id);
    return updatedEmergency;
  }

  private async clearEmergencyCache(
    emergencyId?: string,
  ): Promise<void> {
    const patterns: string[] = ['emergency_configs:*'];

    if (emergencyId) {
      patterns.push(`emergency_config:${emergencyId}`);
    }

    for (const pattern of patterns) {
      const keys: string[] = await this.cacheService.getKeys(pattern);
      for (const key of keys) {
        await this.cacheService.del(key);
      }
    }
  }
}


