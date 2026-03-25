/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import csvParser from 'csv-parser';
import { Readable } from 'stream';
import { PaginatedResult } from '../../core/interfaces/paginated-result.interface';
import { CacheService } from '../../core/services/cache.service';
import { QueryBuilderService, QueryConfig } from '../../core/services/query-builder.service';
import { MESSAGE_CODES } from '../../shared/constants/message-codes';
import { MessageType } from '../../shared/enums/message-type.enum';
import { DefaultStatus } from '../../shared/enums/status.enum';
import { CustomException } from '../../shared/exceptions/custom.exception';
import { CreatePincodeDto } from './dto/create-pincode.dto';
import { QueryPincodeDto } from './dto/query-pincode.dto';
import { UpdatePincodeDto } from './dto/update-pincode.dto';
import { ImportResultDto } from './dto/import-csv.dto';
import { Pincode } from './entities/pincode.entity';
import { IPincodeService } from './interfaces/pincode-service.interface';
import { Country } from '../country/entities/country.entity';
import { State } from '../state/entities/state.entity';
import { City } from '../city/entities/city.entity';

@Injectable()
export class PincodeService implements IPincodeService {
  private readonly queryConfig: QueryConfig<Pincode> = {
    alias: 'pincode',
    searchFields: ['pincode'],
    sortableFields: ['pincode', 'createdAt', 'updatedAt'],
    defaultSortField: 'pincode',
    joins: [
      { relation: 'pincode.city', alias: 'city', type: 'left' },
      { relation: 'city.state', alias: 'state', type: 'left' },
      { relation: 'city.country', alias: 'country', type: 'left' },
    ],
    customFilters: (qb, query: QueryPincodeDto) => {
      if (query.pincode) {
        qb.andWhere('pincode.pincode = :pincode', { pincode: query.pincode });
      }
      if (query.cityId) {
        qb.andWhere('pincode.cityId = :cityId', { cityId: query.cityId });
      }
      if (query.stateId) {
        qb.andWhere('city.stateId = :stateId', { stateId: query.stateId });
      }
      if (query.countryId) {
        qb.andWhere('city.countryId = :countryId', { countryId: query.countryId });
      }
      if (query.status) {
        qb.andWhere('pincode.status = :status', { status: query.status });
      }
    },
  };

  constructor(
    @InjectRepository(Pincode)
    private readonly pincodeRepository: Repository<Pincode>,
    @InjectRepository(Country)
    private readonly countryRepository: Repository<Country>,
    @InjectRepository(State)
    private readonly stateRepository: Repository<State>,
    @InjectRepository(City)
    private readonly cityRepository: Repository<City>,
    private readonly cacheService: CacheService,
    private readonly queryBuilderService: QueryBuilderService,
  ) {}

  async create(createPincodeDto: CreatePincodeDto, createdBy?: string): Promise<Pincode> {
    const existing = await this.pincodeRepository.findOne({
      where: { pincode: createPincodeDto.pincode },
    });
    if (existing) {
      throw new CustomException(
        MESSAGE_CODES.CONFLICT,
        MessageType.ERROR,
        HttpStatus.CONFLICT,
      );
    }

    const pincode = this.pincodeRepository.create(createPincodeDto);
    if (createdBy) {
      pincode.createdBy = createdBy;
    }
    const saved = await this.pincodeRepository.save(pincode);
    await this.clearPincodeCache();
    return saved;
  }

  async findAll(query: QueryPincodeDto): Promise<PaginatedResult<Pincode>> {
    const cacheKey = `pincodes:${JSON.stringify(query)}`;
    const cached = await this.cacheService.get<PaginatedResult<Pincode>>(cacheKey);

    if (cached) {
      return cached;
    }

    const { offset = 0, limit = 10 } = query;
    const queryBuilder = this.queryBuilderService.buildQuery(
      this.pincodeRepository,
      query,
      this.queryConfig,
    );

    const result = await this.queryBuilderService.paginate(queryBuilder, offset, limit);
    await this.cacheService.set(cacheKey, result, 300);

    return result;
  }

  async findOne(id: string): Promise<Pincode> {
    const cacheKey = `pincode:${id}`;
    const cached = await this.cacheService.get<Pincode>(cacheKey);
    if (cached) {
      return cached;
    }

    const pincode = await this.pincodeRepository.findOne({
      where: { id },
      relations: ['city', 'city.state', 'city.country'],
    });
    if (!pincode) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    await this.cacheService.set(cacheKey, pincode, 300);
    return pincode;
  }

  async findByPincode(pincode: string): Promise<Pincode> {
    const cacheKey = `pincode:search:${pincode}`;
    const cached = await this.cacheService.get<Pincode>(cacheKey);
    if (cached) {
      return cached;
    }

    const result = await this.pincodeRepository.findOne({
      where: { pincode, status: DefaultStatus.ACTIVE },
      relations: ['city', 'city.state', 'city.country'],
    });

    if (!result) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    await this.cacheService.set(cacheKey, result, 3600);
    return result;
  }

  async update(id: string, updatePincodeDto: UpdatePincodeDto, updatedBy?: string): Promise<Pincode> {
    const pincode = await this.pincodeRepository.findOne({ where: { id } });
    if (!pincode) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    Object.assign(pincode, updatePincodeDto);
    if (updatedBy) {
      pincode.updatedBy = updatedBy;
    }
    const updated = await this.pincodeRepository.save(pincode);
    await this.clearPincodeCache(pincode.pincode);
    return updated;
  }

  async status(id: string, status: DefaultStatus, updatedBy: string): Promise<Pincode> {
    const pincode = await this.pincodeRepository.findOne({ where: { id } });
    if (!pincode) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    pincode.status = status;
    if (updatedBy) {
      pincode.updatedBy = updatedBy;
    }
    const updated = await this.pincodeRepository.save(pincode);
    await this.clearPincodeCache(pincode.pincode);
    return updated;
  }

  async importFromCsv(file: any, createdBy?: string): Promise<ImportResultDto> {
    const result: ImportResultDto = {
      totalRecords: 0,
      successfulImports: 0,
      failedImports: 0,
      errors: []
    };

    const records: any[] = [];
    const stream = Readable.from(file.buffer);

    return new Promise((resolve, reject) => {
      stream
        .pipe(csvParser())
        .on('data', (data) => records.push(data))
        .on('end', async () => {
          result.totalRecords = records.length;

          for (const record of records) {
            try {
              const { Country: countryName, State: stateName, City: cityName, Pincode: pincodeValue } = record;

              if (!countryName || !stateName || !cityName || !pincodeValue) {
                result.failedImports++;
                result.errors.push(`Missing required fields in record: ${JSON.stringify(record)}`);
                continue;
              }

              // Find or create country (case-insensitive)
              let country = await this.countryRepository.createQueryBuilder('country')
                .where('LOWER(country.name) = LOWER(:name)', { name: countryName.trim() })
                .getOne();
              
              if (!country) {
                country = this.countryRepository.create({
                  name: countryName.trim(),
                  code: countryName.trim().substring(0, 2).toUpperCase(),
                  status: DefaultStatus.ACTIVE,
                  createdBy
                });
                country = await this.countryRepository.save(country);
              }

              // Find or create state (case-insensitive)
              let state = await this.stateRepository.createQueryBuilder('state')
                .where('LOWER(state.name) = LOWER(:name)', { name: stateName.trim() })
                .andWhere('state.countryId = :countryId', { countryId: country.id })
                .getOne();
              
              if (!state) {
                state = this.stateRepository.create({
                  name: stateName.trim(),
                  code: stateName.trim().substring(0, 3).toUpperCase(),
                  countryId: country.id,
                  status: DefaultStatus.ACTIVE,
                  createdBy
                });
                state = await this.stateRepository.save(state);
              }

              // Find or create city (case-insensitive)
              let city = await this.cityRepository.createQueryBuilder('city')
                .where('LOWER(city.name) = LOWER(:name)', { name: cityName.trim() })
                .andWhere('city.stateId = :stateId', { stateId: state.id })
                .andWhere('city.countryId = :countryId', { countryId: country.id })
                .getOne();
              
              if (!city) {
                city = this.cityRepository.create({
                  name: cityName.trim(),
                  countryId: country.id,
                  stateId: state.id,
                  status: DefaultStatus.ACTIVE,
                  createdBy
                });
                city = await this.cityRepository.save(city);
              }

              // Check if pincode already exists
              const existingPincode = await this.pincodeRepository.findOne({ 
                where: { pincode: pincodeValue.trim() } 
              });
              
              if (!existingPincode) {
                const pincode = this.pincodeRepository.create({
                  pincode: pincodeValue.trim(),
                  cityId: city.id,
                  status: DefaultStatus.ACTIVE,
                  createdBy
                });
                await this.pincodeRepository.save(pincode);
                result.successfulImports++;
              } else {
                result.failedImports++;
                result.errors.push(`Pincode ${pincodeValue.trim()} already exists`);
              }
            } catch (error) {
              result.failedImports++;
              result.errors.push(`Error processing record ${JSON.stringify(record)}: ${error.message}`);
            }
          }

          await this.clearPincodeCache();
          resolve(result);
        })
        .on('error', reject);
    });
  }

  private async clearPincodeCache(pincode?: string): Promise<void> {
    const patterns: string[] = ['pincodes:*'];
    if (pincode) {
      patterns.push(`pincode:search:${pincode}`);
    }

    for (const pattern of patterns) {
      const keys: string[] = await this.cacheService.getKeys(pattern);
      for (const key of keys) {
        await this.cacheService.del(key);
      }
    }
  }
}
