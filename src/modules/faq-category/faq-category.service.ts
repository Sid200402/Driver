/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable, HttpStatus } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FaqCategory } from './entities/faq-category.entity';
import { CreateFaqCategoryDto, UpdateFaqCategoryDto } from './dto/faq-category.dto';
import { CustomException } from '../../shared/exceptions/custom.exception';
import { MESSAGE_CODES } from '../../shared/constants/message-codes';
import { MessageType } from '../../shared/enums/message-type.enum';
import { DefaultStatus } from '../../shared/enums/status.enum';

@Injectable()
export class FaqCategoryService {
  constructor(
    @InjectRepository(FaqCategory)
    private readonly faqCategoryRepository: Repository<FaqCategory>,
  ) {}

  async create(createDto: CreateFaqCategoryDto): Promise<FaqCategory> {
    if (createDto.order !== undefined) {
      await this.adjustOrders(createDto.order);
    } else {
      createDto.order = await this.getNextOrder();
    }
    const category = this.faqCategoryRepository.create(createDto);
    return this.faqCategoryRepository.save(category);
  }

  async findAll(query: any = {}): Promise<{ data: any[]; count: number }> {
    const { limit = 10, offset = 0, keyword, status, type } = query;

    const queryBuilder = this.faqCategoryRepository
      .createQueryBuilder('category')
      .leftJoin('faqs', 'faq', 'faq.categoryId = category.id AND faq.status = :faqStatus', { faqStatus: DefaultStatus.ACTIVE })
      .addSelect('COUNT(faq.id)', 'faqCount')
      .groupBy('category.id');

    if (keyword) {
      queryBuilder.andWhere('(category.name LIKE :keyword OR category.description LIKE :keyword)', {
        keyword: `%${keyword}%`,
      });
    }

    if (status) {
      queryBuilder.andWhere('category.status = :status', { status });
    }

    if (type) {
      queryBuilder.andWhere('category.type = :type', { type });
    }

    const countQueryBuilder = this.faqCategoryRepository.createQueryBuilder('category');
    
    if (keyword) {
      countQueryBuilder.andWhere('(category.name LIKE :keyword OR category.description LIKE :keyword)', {
        keyword: `%${keyword}%`,
      });
    }

    if (status) {
      countQueryBuilder.andWhere('category.status = :status', { status });
    }

    if (type) {
      countQueryBuilder.andWhere('category.type = :type', { type });
    }

    const [data, count] = await Promise.all([
      queryBuilder
        .orderBy('category.order', 'ASC')
        .addOrderBy('category.createdAt', 'DESC')
        .limit(limit)
        .offset(offset)
        .getRawAndEntities(),
      countQueryBuilder.getCount()
    ]);

    const result = data.entities.map((entity, index) => ({
      ...entity,
      faqCount: parseInt(data.raw[index].faqCount) || 0
    }));

    return { data: result, count };
  }

  async findOne(id: string): Promise<FaqCategory> {
    const category = await this.faqCategoryRepository.findOne({ where: { id } });
    if (!category) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }
    return category;
  }

  async update(id: string, updateDto: UpdateFaqCategoryDto): Promise<FaqCategory> {
    const category = await this.findOne(id);
    if (updateDto.order !== undefined && updateDto.order !== category.order) {
      await this.adjustOrders(updateDto.order, id);
    }
    Object.assign(category, updateDto);
    return this.faqCategoryRepository.save(category);
  }

  async updateStatus(id: string, status: DefaultStatus, updatedBy: string): Promise<FaqCategory> {
    const category = await this.findOne(id);
    category.status = status;
    category.updatedBy = updatedBy;
    return this.faqCategoryRepository.save(category);
  }

  async hardDelete(id: string): Promise<void> {
    const category = await this.findOne(id);
    await this.faqCategoryRepository.remove(category);
  }

  async bulkReorder(items: Array<{ id: string; order: number }>, updatedBy?: string): Promise<void> {
    await this.faqCategoryRepository.manager.transaction(async (manager) => {
      for (const item of items) {
        await manager.update(FaqCategory, item.id, { 
          order: item.order,
          updatedBy 
        });
      }
    });
  }

  private async getNextOrder(): Promise<number> {
    const result = await this.faqCategoryRepository
      .createQueryBuilder('category')
      .select('MAX(category.order)', 'maxOrder')
      .getRawOne();
    return (result?.maxOrder ?? 0) + 1;
  }

  private async adjustOrders(newOrder: number, excludeId?: string): Promise<void> {
    const query = this.faqCategoryRepository
      .createQueryBuilder()
      .update(FaqCategory)
      .set({ order: () => '"order" + 1' })
      .where('"order" >= :newOrder', { newOrder });
    
    if (excludeId) {
      query.andWhere('id != :excludeId', { excludeId });
    }
    
    await query.execute();
  }
}
