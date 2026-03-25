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
import { CreateSerialNumberDto } from './dto/create-serial-number.dto';
import { QuerySerialNumberDto } from './dto/query-serial-number.dto';
import { UpdateSerialNumberDto } from './dto/update-serial-number.dto';
import { SerialNumber } from './entities/serial-number.entity';
import { ISerialNumberService } from './interfaces/serial-number-service.interface';

@Injectable()
export class SerialNumberService implements ISerialNumberService {
  private readonly queryConfig: QueryConfig<SerialNumber> = {
    alias: 'serial',
    searchFields: ['moduleName', 'prefix'],
    sortableFields: ['moduleName', 'createdAt', 'updatedAt', 'status'],
    defaultSortField: 'createdAt',
    customFilters: (qb, query: QuerySerialNumberDto) => {
      if (query.status?.length) {
        qb.andWhere('serial.status IN (:...status)', {
          status: query.status,
        });
      }
    },
  };

  constructor(
    @InjectRepository(SerialNumber)
    private readonly serialRepository: Repository<SerialNumber>,
    private readonly cacheService: CacheService,
    private readonly queryBuilderService: QueryBuilderService,
  ) {}

  async create(createSerialNumberDto: CreateSerialNumberDto): Promise<SerialNumber> {
    const serial = this.serialRepository.create({
      ...createSerialNumberDto,
      currentSequence: 0,
    });
    const savedSerial = await this.serialRepository.save(serial);
    await this.clearSerialCache();
    return savedSerial;
  }

  async findAll(query: QuerySerialNumberDto): Promise<PaginatedResult<SerialNumber>> {
    const cacheKey = `serial_numbers:${JSON.stringify(query)}`;
    const cached =
      await this.cacheService.get<PaginatedResult<SerialNumber>>(cacheKey);

    if (cached) {
      return cached;
    }

    const { limit = 10, offset = 0 } = query;
    const queryBuilder = this.queryBuilderService.buildQuery(
      this.serialRepository,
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

  async findOne(id: string): Promise<SerialNumber> {
    const cacheKey = `serial_number:${id}`;
    const cachedSerial = await this.cacheService.get<SerialNumber>(cacheKey);
    if (cachedSerial) {
      return cachedSerial;
    }

    const serial = await this.serialRepository.findOne({
      where: { id },
    });
    if (!serial) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    await this.cacheService.set(cacheKey, serial, 300);
    return serial;
  }

  async update(
    id: string,
    updateSerialNumberDto: UpdateSerialNumberDto,
  ): Promise<SerialNumber> {
    const serial = await this.serialRepository.findOne({
      where: { id },
    });
    if (!serial) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    Object.assign(serial, updateSerialNumberDto);
    const updatedSerial = await this.serialRepository.save(serial);
    await this.clearSerialCache(id);
    return updatedSerial;
  }

  async status(
    id: string,
    status: DefaultStatus,
    updatedBy: string,
  ): Promise<SerialNumber> {
    const serial = await this.serialRepository.findOne({
      where: { id },
    });
    if (!serial) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    serial.status = status;
    serial.updatedBy = updatedBy;
    const updatedSerial = await this.serialRepository.save(serial);
    await this.clearSerialCache(id);
    return updatedSerial;
  }

  async generateSerial(moduleName: string): Promise<string> {
    let serial = await this.serialRepository.findOne({
      where: { moduleName },
    });

    if (!serial) {
      serial = this.serialRepository.create({
        moduleName,
        currentSequence: 0,
        prefix: moduleName.substring(0, 3).toUpperCase(),
        paddingLength: 3,
      });
      serial = await this.serialRepository.save(serial);
    }

    serial.currentSequence += 1;
    await this.serialRepository.save(serial);

    const paddedNumber = String(serial.currentSequence).padStart(serial.paddingLength, '0');
    return `${serial.prefix}-${paddedNumber}`;
  }

  private async clearSerialCache(
    serialId?: string,
  ): Promise<void> {
    const patterns: string[] = ['serial_numbers:*'];

    if (serialId) {
      patterns.push(`serial_number:${serialId}`);
    }

    for (const pattern of patterns) {
      const keys: string[] = await this.cacheService.getKeys(pattern);
      for (const key of keys) {
        await this.cacheService.del(key);
      }
    }
  }
}


