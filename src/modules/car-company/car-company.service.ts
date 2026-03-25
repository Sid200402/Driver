/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable, HttpStatus } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CacheService } from '../../core/services/cache.service';
import { MESSAGE_CODES } from '../../shared/constants/message-codes';
import { MessageType } from '../../shared/enums/message-type.enum';
import { DefaultStatus } from '../../shared/enums/status.enum';
import { CustomException } from '../../shared/exceptions/custom.exception';
import { CreateCarCompanyDto } from './dto/create-car-company.dto';
import { QueryCarCompanyDto } from './dto/query-car-company.dto';
import { UpdateCarCompanyDto } from './dto/update-car-company.dto';
import { CarCompany } from './entities/car-company.entity';
import { ICarCompanyService } from './interfaces/car-company-service.interface';

@Injectable()
export class CarCompanyService implements ICarCompanyService {
  private readonly CACHE_TTL = 300;

  constructor(
    @InjectRepository(CarCompany)
    private readonly carCompanyRepository: Repository<CarCompany>,
    private readonly cacheService: CacheService,
  ) {}

  private async invalidateCache(): Promise<void> {
    const patterns = ['car-company:*', 'car-companies:*'];
    await Promise.all(patterns.map(pattern => 
      this.cacheService.getKeys(pattern).then(keys => 
        Promise.all(keys.map(key => this.cacheService.del(key)))
      )
    ));
  }

  async create(createDto: CreateCarCompanyDto): Promise<CarCompany> {
    const carCompany = this.carCompanyRepository.create(createDto);
    const result = await this.carCompanyRepository.save(carCompany);
    await this.invalidateCache();
    return result;
  }

  async findAll(query: QueryCarCompanyDto): Promise<[CarCompany[], number]> {
    const cacheKey = `car-companies:${JSON.stringify(query)}`;
    let result = await this.cacheService.get<[CarCompany[], number]>(cacheKey);

    if (!result) {
      const { limit = 10, offset = 0, status, search } = query;
      const queryBuilder = this.carCompanyRepository
        .createQueryBuilder('carCompany')
        .select([
          'carCompany.id',
          'carCompany.name',
          'carCompany.logo',
          'carCompany.description',
          'carCompany.status',
          'carCompany.createdAt',
          'carCompany.updatedAt'
        ]);

      if (status) {
        queryBuilder.andWhere('carCompany.status = :status', { status });
      }

      if (search) {
        queryBuilder.andWhere('(carCompany.name LIKE :search OR carCompany.description LIKE :search)', {
          search: `%${search}%`,
        });
      }

      result = await queryBuilder
        .orderBy('carCompany.createdAt', 'DESC')
        .skip(offset)
        .take(limit)
        .getManyAndCount();

      await this.cacheService.set(cacheKey, result, this.CACHE_TTL);
    }

    return result;
  }

  async findOne(id: string): Promise<CarCompany> {
    const cacheKey = `car-company:${id}`;
    let carCompany = await this.cacheService.get<CarCompany>(cacheKey);

    if (!carCompany) {
      carCompany = await this.carCompanyRepository.findOne({ where: { id } });
      if (!carCompany) {
        throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
      }
      await this.cacheService.set(cacheKey, carCompany, this.CACHE_TTL);
    }
    return carCompany;
  }

  async update(id: string, updateDto: UpdateCarCompanyDto): Promise<CarCompany> {
    await this.findOne(id);
    await this.carCompanyRepository.update(id, updateDto);
    await this.invalidateCache();
    return this.findOne(id);
  }

  async updateStatus(id: string, status: DefaultStatus): Promise<CarCompany> {
    await this.findOne(id);
    await this.carCompanyRepository.update(id, { status });
    await this.invalidateCache();
    return this.findOne(id);
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id);
    await this.carCompanyRepository.softDelete(id);
    await this.invalidateCache();
  }
}
