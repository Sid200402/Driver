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
import { CreateTransmissionTypeDto } from './dto/create-transmission-type.dto';
import { QueryTransmissionTypeDto } from './dto/query-transmission-type.dto';
import { UpdateTransmissionTypeDto } from './dto/update-transmission-type.dto';
import { TransmissionType } from './entities/transmission-type.entity';
import { ITransmissionTypeService } from './interfaces/transmission-type-service.interface';

@Injectable()
export class TransmissionTypeService implements ITransmissionTypeService {
  private readonly queryConfig: QueryConfig<TransmissionType> = {
    alias: 'transmission',
    searchFields: ['type', 'transmissionId', 'description', 'fare'],
    sortableFields: ['type', 'createdAt', 'updatedAt', 'status'],
    defaultSortField: 'createdAt',
    customFilters: (qb, query: QueryTransmissionTypeDto) => {
      if (query.status) {
        const statuses = Array.isArray(query.status) ? query.status : [query.status];
        qb.andWhere('transmission.status IN (:...status)', { status: statuses });
      }
    },
  };

  constructor(
    @InjectRepository(TransmissionType)
    private readonly transmissionRepository: Repository<TransmissionType>,
    private readonly cacheService: CacheService,
    private readonly queryBuilderService: QueryBuilderService,
  ) {}

  async create(createTransmissionTypeDto: CreateTransmissionTypeDto): Promise<TransmissionType> {
    const transmissionId = await this.generateTransmissionId();
    const transmission = this.transmissionRepository.create({
      ...createTransmissionTypeDto,
      transmissionId,
    });
    const savedTransmission = await this.transmissionRepository.save(transmission);
    await this.clearTransmissionCache();
    return savedTransmission;
  }

  async findAll(query: QueryTransmissionTypeDto): Promise<PaginatedResult<TransmissionType>> {
    const cacheKey = `transmission_types:${JSON.stringify(query)}`;
    const cached = await this.cacheService.get<PaginatedResult<TransmissionType>>(cacheKey);

    if (cached) {
      return cached;
    }

    const { limit = 10, offset = 0 } = query;
    const queryBuilder = this.queryBuilderService.buildQuery(
      this.transmissionRepository,
      query,
      this.queryConfig,
    );

    const result = await this.queryBuilderService.paginate(
      queryBuilder,
      offset,
      limit,
    );

    await this.cacheService.set(cacheKey, result, 300);
    return result;
  }

  async findOne(id: string): Promise<TransmissionType> {
    const cacheKey = `transmission_type:${id}`;
    const cachedTransmission = await this.cacheService.get<TransmissionType>(cacheKey);
    if (cachedTransmission) {
      return cachedTransmission;
    }

    const transmission = await this.transmissionRepository.findOne({
      where: { id },
    });
    if (!transmission) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    await this.cacheService.set(cacheKey, transmission, 300);
    return transmission;
  }

  async update(
    id: string,
    updateTransmissionTypeDto: UpdateTransmissionTypeDto,
  ): Promise<TransmissionType> {
    const transmission = await this.transmissionRepository.findOne({
      where: { id },
    });
    if (!transmission) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    Object.assign(transmission, updateTransmissionTypeDto);
    const updatedTransmission = await this.transmissionRepository.save(transmission);
    await this.clearTransmissionCache(id);
    return updatedTransmission;
  }

  async status(
    id: string,
    status: DefaultStatus,
    updatedBy: string,
  ): Promise<TransmissionType> {
    const transmission = await this.transmissionRepository.findOne({
      where: { id },
    });
    if (!transmission) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    transmission.status = status;
    transmission.updatedBy = updatedBy;
    const updatedTransmission = await this.transmissionRepository.save(transmission);
    await this.clearTransmissionCache(id);
    return updatedTransmission;
  }

  private async generateTransmissionId(): Promise<string> {
    const count = await this.transmissionRepository.count();
    return `TRN-${String(count + 1).padStart(3, '0')}`;
  }

  private async clearTransmissionCache(
    transmissionId?: string,
  ): Promise<void> {
    const patterns: string[] = ['transmission_types:*'];

    if (transmissionId) {
      patterns.push(`transmission_type:${transmissionId}`);
    }

    for (const pattern of patterns) {
      const keys: string[] = await this.cacheService.getKeys(pattern);
      for (const key of keys) {
        await this.cacheService.del(key);
      }
    }
  }
}


