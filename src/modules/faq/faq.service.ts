/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable, HttpStatus } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Brackets } from 'typeorm';
import { Faq } from './entities/faq.entity';
import { CreateFaqDto, QueryFaqDto, UpdateFaqDto } from './dto/faq.dto';
import { CustomException } from '../../shared/exceptions/custom.exception';
import { MESSAGE_CODES } from '../../shared/constants/message-codes';
import { MessageType } from '../../shared/enums/message-type.enum';
import { DefaultStatus } from '../../shared/enums/status.enum';
import { FaqType } from '../../shared/enums/faq-type.enum';

@Injectable()
export class FaqService {
  constructor(
    @InjectRepository(Faq)
    private readonly faqRepository: Repository<Faq>,
  ) {}

  async createFaq(createDto: CreateFaqDto): Promise<Faq> {
    if (createDto.order !== undefined) {
      await this.adjustOrders(createDto.categoryId, createDto.order);
    } else {
      createDto.order = await this.getNextOrder(createDto.categoryId);
    }
    const faq = this.faqRepository.create(createDto);
    return this.faqRepository.save(faq);
  }

  async findAllFaqs(query: QueryFaqDto): Promise<{ data: any[]; count: number }> {
    

    const queryBuilder = this.faqRepository
      .createQueryBuilder('faq')
      .leftJoin('faq_categories', 'category', 'category.id = faq.categoryId')
      .select([
        'faq.id',
        'faq.question',
        'faq.answer',
        'faq.categoryId',
        'faq.order',
        'faq.status',
        'faq.createdAt',
        'faq.updatedAt',
        'category.id',
        'category.name'
      ]);

    if (query.search) {
      queryBuilder.andWhere(new Brackets(qb => {
        qb.where('faq.question LIKE :search', { search: `%${query.search}%` })
          .orWhere('faq.answer LIKE :search', { search: `%${query.search}%` });
      }));
    }

    if (query.categoryId) {
      queryBuilder.andWhere('faq.categoryId = :categoryId', { categoryId: query.categoryId });
    }

    if (query.status) {
      queryBuilder.andWhere('faq.status = :status', { status: query.status });
    }

    const total = await this.faqRepository.count();
    const data = await queryBuilder
      .orderBy('faq.order', 'ASC')
      .addOrderBy('faq.createdAt', 'DESC')
      .take(query.limit)
      .skip(query.offset)
      .getRawMany();

    return { data, count: total };
  }

  async findOneFaq(id: string): Promise<Faq> {
    const faq = await this.faqRepository.findOne({ where: { id } });
    if (!faq) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }
    return faq;
  }

  async updateFaq(id: string, updateDto: UpdateFaqDto): Promise<Faq> {
    const faq = await this.findOneFaq(id);
    if (updateDto.order !== undefined && updateDto.order !== faq.order) {
      await this.adjustOrders(faq.categoryId, updateDto.order, id);
    }
    Object.assign(faq, updateDto);
    return this.faqRepository.save(faq);
  }

  async updateFaqStatus(id: string, status: DefaultStatus, updatedBy: string): Promise<Faq> {
    const faq = await this.findOneFaq(id);
    faq.status = status;
    faq.updatedBy = updatedBy;
    return this.faqRepository.save(faq);
  }

  async hardDeleteFaq(id: string): Promise<void> {
    const faq = await this.findOneFaq(id);
    await this.faqRepository.remove(faq);
  }

  async findFaqsByType(type: FaqType, categoryId?: string): Promise<{ data: any[]; total: number }> {
    console.log('=== FAQ Service Debug ===');
    console.log('Service received type:', type);
    console.log('Service received categoryId:', categoryId);
    
    const queryBuilder = this.faqRepository
      .createQueryBuilder('faq')
      .leftJoin('faq.category', 'category')
      .where('faq.status = :faqStatus', { faqStatus: DefaultStatus.ACTIVE })
      .andWhere('category.status = :categoryStatus', { categoryStatus: DefaultStatus.ACTIVE })
      .andWhere('category.type = :type', { type });

    if (categoryId) {
      queryBuilder.andWhere('category.id = :categoryId', { categoryId });
    }

    const [result, total] = await Promise.all([
      queryBuilder
        .orderBy('category.order', 'ASC')
        .addOrderBy('faq.order', 'ASC')
        .getRawMany(),
      queryBuilder.getCount()
    ]);

    console.log('Raw result:', result);
    console.log('Total count:', total);

    return { data: result, total };
  }

  async bulkReorder(items: Array<{ id: string; order: number }>, updatedBy?: string): Promise<void> {
    await this.faqRepository.manager.transaction(async (manager) => {
      for (const item of items) {
        await manager.update(Faq, item.id, { 
          order: item.order,
          updatedBy 
        });
      }
    });
  }

  private async getNextOrder(categoryId: string): Promise<number> {
    const result = await this.faqRepository
      .createQueryBuilder('faq')
      .select('MAX(faq.order)', 'maxOrder')
      .where('faq.categoryId = :categoryId', { categoryId })
      .getRawOne();
    return (result?.maxOrder ?? 0) + 1;
  }

  private async adjustOrders(categoryId: string, newOrder: number, excludeId?: string): Promise<void> {
    const query = this.faqRepository
      .createQueryBuilder()
      .update(Faq)
      .set({ order: () => '"order" + 1' })
      .where('categoryId = :categoryId', { categoryId })
      .andWhere('"order" >= :newOrder', { newOrder });
    
    if (excludeId) {
      query.andWhere('id != :excludeId', { excludeId });
    }
    
    await query.execute();
  }
}
