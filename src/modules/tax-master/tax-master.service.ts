/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Not } from 'typeorm';
import { CacheService } from '../../core/services/cache.service';
import { MESSAGE_CODES } from '../../shared/constants/message-codes';
import { MessageType } from '../../shared/enums/message-type.enum';
import { DefaultStatus } from '../../shared/enums/status.enum';
import { CustomException } from '../../shared/exceptions/custom.exception';
import type { CreateTaxMasterDto } from './dto/create-tax-master.dto';
import type { QueryTaxMasterDto } from './dto/query-tax-master.dto';
import type { UpdateTaxMasterDto } from './dto/update-tax-master.dto';
import { TaxMaster } from './entities/tax-master.entity';
import type { ITaxMasterService } from './interfaces/tax-master-service.interface';

@Injectable()
export class TaxMasterService implements ITaxMasterService {
  private readonly CACHE_TTL = 300;

  constructor(
    @InjectRepository(TaxMaster)
    private readonly taxMasterRepository: Repository<TaxMaster>,
    private readonly cacheService: CacheService,
  ) { }

  private async invalidateCache(): Promise<void> {
    const patterns = ['tax:*', 'taxes:*'];
    await Promise.all(patterns.map(pattern => 
      this.cacheService.getKeys(pattern).then(keys => 
        Promise.all(keys.map(key => this.cacheService.del(key)))
      )
    ));
  }

  async findAll(query: QueryTaxMasterDto): Promise<{ data: TaxMaster[]; count: number }> {
    const cacheKey = `taxes:${JSON.stringify(query)}`;
    let result = await this.cacheService.get<{ data: TaxMaster[]; count: number }>(cacheKey);

    if (!result) {
      const { limit = 10, offset = 0, keyword, status } = query;
      const queryBuilder = this.taxMasterRepository
        .createQueryBuilder('taxMaster')
        .select([
          'taxMaster.id',
          'taxMaster.taxId',
          'taxMaster.name',
          'taxMaster.percentage',
          'taxMaster.description',
          'taxMaster.status',
          'taxMaster.createdAt',
          'taxMaster.updatedAt'
        ]);
        
      // If no status provided, exclude deleted records by default
      if (!status) {
        queryBuilder.where('taxMaster.status != :deletedStatus', { deletedStatus: DefaultStatus.DELETED });
      } else {
        queryBuilder.where('taxMaster.status = :status', { status });
      }
      
      if (keyword) {
        queryBuilder.andWhere('(taxMaster.name LIKE :keyword OR taxMaster.description LIKE :keyword)',
          { keyword: `%${keyword}%` });
      }

      const [data, count] = await queryBuilder
        .orderBy('taxMaster.createdAt', 'DESC')
        .take(limit)
        .skip(offset)
        .getManyAndCount();

      result = { data, count };
      await this.cacheService.set(cacheKey, result, this.CACHE_TTL);
    }

    return result;
  }

  async findOne(id: string) {
    const cacheKey = `tax:${id}`;
    let taxMaster = await this.cacheService.get<TaxMaster>(cacheKey);

    if (!taxMaster) {
      taxMaster = await this.taxMasterRepository.findOne({ where: { id } });
      if (!taxMaster) {
        throw new CustomException(
          MESSAGE_CODES.NOT_FOUND,
          MessageType.ERROR,
          HttpStatus.NOT_FOUND,
        );
      }
      await this.cacheService.set(cacheKey, taxMaster, this.CACHE_TTL);
    }
    return taxMaster;
  }

  async create(createTaxMasterDto: CreateTaxMasterDto) {
    const taxId = `TAX${Date.now()}`;
    const taxMaster = this.taxMasterRepository.create({ ...createTaxMasterDto, taxId });
    const result = await this.taxMasterRepository.save(taxMaster);
    await this.invalidateCache();
    return result;
  }

  async update(id: string, updateTaxMasterDto: UpdateTaxMasterDto, updatedBy: string) {
    const taxMaster = await this.taxMasterRepository.findOne({ where: { id } });
    if (!taxMaster) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }
    Object.assign(taxMaster, updateTaxMasterDto, { updatedBy });
    const result = await this.taxMasterRepository.save(taxMaster);
    await this.invalidateCache();
    return result;
  }

  async status(id: string, status: DefaultStatus, updatedBy: string) {
    const taxMaster = await this.taxMasterRepository.findOne({ where: { id } });

    if (!taxMaster) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    taxMaster.status = status;
    if (updatedBy && updatedBy !== 'system') {
      taxMaster.updatedBy = updatedBy;
    }

    const result = await this.taxMasterRepository.save(taxMaster);
    await this.invalidateCache();
    return result;
  }

  async getStats(): Promise<{
    totalTaxRules: number;
    activeRules: number;
    deactiveRules: number;
    pendingRules: number;
    deletedRules: number;
    totalTaxCollectedMTD: number;
    avgTaxRate: number;
  }> {
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const [totalTaxRules, activeRules, deactiveRules, pendingRules, deletedRules, avgTaxRate, taxCollectedMTD] = await Promise.all([
      this.taxMasterRepository.count({ where: { status: Not(DefaultStatus.DELETED) } }),
      this.taxMasterRepository.count({ where: { status: DefaultStatus.ACTIVE } }),
      this.taxMasterRepository.count({ where: { status: DefaultStatus.DEACTIVE } }),
      this.taxMasterRepository.count({ where: { status: DefaultStatus.PENDING } }),
      this.taxMasterRepository.count({ where: { status: DefaultStatus.DELETED } }),
      this.taxMasterRepository
        .createQueryBuilder('taxMaster')
        .select('AVG(taxMaster.percentage)', 'avgRate')
        .where('taxMaster.status = :status', { status: DefaultStatus.ACTIVE })
        .getRawOne(),
      this.taxMasterRepository.manager
        .createQueryBuilder()
        .select('COALESCE(SUM(r.taxAmount), 0)', 'total')
        .from('rides', 'r')
        .where('r.status = :status', { status: 'COMPLETED' })
        .andWhere('r.completedAt >= :startDate', { startDate: startOfMonth })
        .getRawOne()
    ]);

    return {
      totalTaxRules,
      activeRules,
      deactiveRules,
      pendingRules,
      deletedRules,
      totalTaxCollectedMTD: Number(taxCollectedMTD?.total || 0),
      avgTaxRate: parseFloat(avgTaxRate?.avgRate || '0')
    };
  }

  async findAllForPublic(query: QueryTaxMasterDto): Promise<{ data: TaxMaster[]; count: number }> {
    const { limit = 10, offset = 0, keyword } = query;
    const queryBuilder = this.taxMasterRepository
      .createQueryBuilder('taxMaster')
      .select([
        'taxMaster.id',
        'taxMaster.taxId',
        'taxMaster.name',
        'taxMaster.percentage',
        'taxMaster.description'
      ])
      .where('taxMaster.status = :status', { status: DefaultStatus.ACTIVE });

    if (keyword) {
      queryBuilder.andWhere('(taxMaster.name LIKE :keyword OR taxMaster.description LIKE :keyword)',
        { keyword: `%${keyword}%` });
    }

    const [data, count] = await queryBuilder
      .orderBy('taxMaster.createdAt', 'DESC')
      .take(limit)
      .skip(offset)
      .getManyAndCount();

    return { data, count };
  }
}

