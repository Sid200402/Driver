/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { SurgePricing, SurgeStatus } from './entities/surge-pricing.entity';
import { CreateSurgePricingDto } from './dto/create-surge-pricing.dto';
import { UpdateSurgePricingDto } from './dto/update-surge-pricing.dto';
import { QuerySurgePricingDto } from './dto/query-surge-pricing.dto';
import { BulkUpdateStatusDto, BulkDeleteDto } from './dto/bulk-operations.dto';
import { ISurgePricingService } from './interfaces/surge-pricing-service.interface';
import { SortOrder } from '../../shared/enums/sort.enum';

@Injectable()
export class SurgePricingService implements ISurgePricingService {
  constructor(
    @InjectRepository(SurgePricing)
    private surgePricingRepository: Repository<SurgePricing>,
  ) { }

  async create(createDto: CreateSurgePricingDto): Promise<SurgePricing> {
    const surgePrice = createDto.basePrice * createDto.multiplier;

    const surgePricing = new SurgePricing();
    surgePricing.location = createDto.location;
    surgePricing.multiplier = createDto.multiplier;
    surgePricing.startTime = new Date(createDto.startTime);
    surgePricing.endTime = createDto.endTime ? new Date(createDto.endTime) : null;
    surgePricing.reason = createDto.reason;
    surgePricing.status = createDto.status || SurgeStatus.ACTIVE;
    surgePricing.basePrice = createDto.basePrice;
    surgePricing.surgePrice = surgePrice;
    surgePricing.zoneId = createDto.zoneId || null;
    surgePricing.isDeleted = false;

    return this.surgePricingRepository.save(surgePricing);
  }

  async findAll(query: QuerySurgePricingDto): Promise<[SurgePricing[], number]> {
    const queryBuilder = this.surgePricingRepository.createQueryBuilder('surge')
      .where('surge.isDeleted = :isDeleted', { isDeleted: false });

    if (query.search) {
      queryBuilder.andWhere('(surge.location LIKE :search OR surge.reason LIKE :search)',
        { search: `%${query.search}%` });
    }

    if (query.location) {
      queryBuilder.andWhere('surge.location LIKE :location', { location: `%${query.location}%` });
    }

    if (query.status) {
      queryBuilder.andWhere('surge.status = :status', { status: query.status });
    }

    if (query.zoneId) {
      queryBuilder.andWhere('surge.zoneId = :zoneId', { zoneId: query.zoneId });
    }

    if (query.minMultiplier) {
      queryBuilder.andWhere('surge.multiplier >= :minMultiplier', { minMultiplier: query.minMultiplier });
    }

    if (query.maxMultiplier) {
      queryBuilder.andWhere('surge.multiplier <= :maxMultiplier', { maxMultiplier: query.maxMultiplier });
    }

    if (query.fromDate) {
      queryBuilder.andWhere('surge.createdAt >= :fromDate', { fromDate: new Date(query.fromDate) });
    }

    if (query.toDate) {
      queryBuilder.andWhere('surge.createdAt <= :toDate', { toDate: new Date(query.toDate) });
    }

    if (query.sortKey && query.sortValue && (query.sortValue === SortOrder.ASC || query.sortValue === SortOrder.DESC)) {
      queryBuilder.orderBy(`surge.${query.sortKey}`, query.sortValue);
    } else {
      queryBuilder.orderBy('surge.createdAt', 'DESC');
    }

    if (query.limit) {
      queryBuilder.limit(query.limit);
    }

    if (query.offset) {
      queryBuilder.offset(query.offset);
    }

    return queryBuilder.getManyAndCount();
  }

  async findById(id: string): Promise<SurgePricing> {
    const surgePricing = await this.surgePricingRepository.findOne({
      where: { id, isDeleted: false },
      relations: ['zone']
    });

    if (!surgePricing) {
      throw new NotFoundException(`Surge pricing with ID ${id} not found`);
    }

    return surgePricing;
  }

  async update(id: string, updateDto: UpdateSurgePricingDto): Promise<SurgePricing> {
    const surgePricing = await this.findById(id);

    const updateData: any = { ...updateDto };

    if (updateDto.basePrice && updateDto.multiplier) {
      updateData.surgePrice = updateDto.basePrice * updateDto.multiplier;
    } else if (updateDto.basePrice && surgePricing.multiplier) {
      updateData.surgePrice = updateDto.basePrice * surgePricing.multiplier;
    } else if (updateDto.multiplier && surgePricing.basePrice) {
      updateData.surgePrice = surgePricing.basePrice * updateDto.multiplier;
    }

    if (updateDto.startTime) {
      updateData.startTime = new Date(updateDto.startTime);
    }

    if (updateDto.endTime) {
      updateData.endTime = new Date(updateDto.endTime);
    }

    await this.surgePricingRepository.update(id, updateData);
    return this.findById(id);
  }

  async delete(id: string): Promise<void> {
    const surgePricing = await this.findById(id);
    await this.surgePricingRepository.update(id, { isDeleted: true });
  }

  async hardDelete(id: string): Promise<void> {
    const surgePricing = await this.findById(id);
    await this.surgePricingRepository.delete(id);
  }

  async activate(id: string): Promise<SurgePricing> {
    await this.surgePricingRepository.update(id, { status: SurgeStatus.ACTIVE });
    return this.findById(id);
  }

  async deactivate(id: string): Promise<SurgePricing> {
    await this.surgePricingRepository.update(id, { status: SurgeStatus.INACTIVE });
    return this.findById(id);
  }

  async bulkUpdateStatus(bulkUpdateDto: BulkUpdateStatusDto): Promise<void> {
    const { ids, status } = bulkUpdateDto;

    const existingRecords = await this.surgePricingRepository.find({
      where: { id: In(ids), isDeleted: false }
    });

    if (existingRecords.length !== ids.length) {
      throw new BadRequestException('Some surge pricing records not found');
    }

    await this.surgePricingRepository.update(
      { id: In(ids) },
      { status }
    );
  }

  async bulkDelete(bulkDeleteDto: BulkDeleteDto): Promise<void> {
    const { ids } = bulkDeleteDto;

    const existingRecords = await this.surgePricingRepository.find({
      where: { id: In(ids), isDeleted: false }
    });

    if (existingRecords.length !== ids.length) {
      throw new BadRequestException('Some surge pricing records not found');
    }

    await this.surgePricingRepository.update(
      { id: In(ids) },
      { isDeleted: true }
    );
  }

  async getActiveSurgeByLocation(location: string): Promise<SurgePricing | null> {
    return this.surgePricingRepository.findOne({
      where: {
        location,
        status: SurgeStatus.ACTIVE,
        isDeleted: false,
      },
    });
  }

  async calculateSurgePrice(basePrice: number, location: string): Promise<number> {
    const activeSurge = await this.getActiveSurgeByLocation(location);
    return activeSurge ? basePrice * activeSurge.multiplier : basePrice;
  }
}

