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
import { PaginatedResult } from '../../core/interfaces/paginated-result.interface';
import { QueryPaymentSettingsDto } from './dto/query-payment-settings.dto';
import { CreatePaymentSettingsDto } from './dto/create-payment-settings.dto';
import { UpdatePaymentSettingsDto } from './dto/update-payment-settings.dto';
import { PaymentSettings } from './entities/payment-settings.entity';
import { CustomException } from '../../shared/exceptions/custom.exception';
import { MESSAGE_CODES } from '../../shared/constants/message-codes';
import { MessageType } from '../../shared/enums/message-type.enum';
import { PaymentGateway } from '../../shared/enums/payment-gateway.enum';

@Injectable()
export class PaymentSettingsService {
  private readonly CACHE_TTL = 300;

  constructor(
    @InjectRepository(PaymentSettings)
    private readonly paymentSettingsRepository: Repository<PaymentSettings>,
    private readonly cacheService: CacheService,
  ) {}

  private async invalidateCache(): Promise<void> {
    const patterns = ['payment-setting:*', 'payment-settings:*'];
    await Promise.all(patterns.map(pattern => 
      this.cacheService.getKeys(pattern).then(keys => 
        Promise.all(keys.map(key => this.cacheService.del(key)))
      )
    ));
  }

  async create(createDto: CreatePaymentSettingsDto): Promise<PaymentSettings> {
    const existing = await this.paymentSettingsRepository.findOne({
      where: { gatewayName: createDto.gatewayName }
    });

    if (existing) {
      throw new CustomException(
        MESSAGE_CODES.VALIDATION_ERROR,
        MessageType.ERROR,
        HttpStatus.CONFLICT,
      );
    }

    const settings = this.paymentSettingsRepository.create(createDto);
    const result = await this.paymentSettingsRepository.save(settings);
    await this.invalidateCache();
    return result;
  }

  async findAll(query: QueryPaymentSettingsDto): Promise<PaginatedResult<PaymentSettings>> {
    const cacheKey = `payment-settings:${JSON.stringify(query)}`;
    let result = await this.cacheService.get<PaginatedResult<PaymentSettings>>(cacheKey);

    if (!result) {
      const { offset = 0, limit = 10 } = query;
      
      const queryBuilder = this.paymentSettingsRepository
        .createQueryBuilder('settings')
        .select([
          'settings.id',
          'settings.gatewayName',
          'settings.minAmount',
          'settings.maxAmount',
          'settings.globalPaymentLimit',
          'settings.enableAutoRefunds',
          'settings.sendEmailNotifications',
          'settings.enableWebhookEvents',
          'settings.createdAt',
          'settings.updatedAt'
        ]);

      if (query.keyword) {
        queryBuilder.andWhere(
          '(settings.gatewayName ILIKE :search)',
          { search: `%${query.keyword}%` }
        );
      }

      const [data, total] = await queryBuilder
        .orderBy('settings.createdAt', 'DESC')
        .take(limit)
        .skip(offset)
        .getManyAndCount();
      
      result = { data, total };
      await this.cacheService.set(cacheKey, result, this.CACHE_TTL);
    }
    
    return result;
  }

  async findOne(id: string): Promise<PaymentSettings> {
    const settings = await this.paymentSettingsRepository.findOne({ where: { id } });
    
    if (!settings) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }
    
    return settings;
  }

  async findByGateway(gatewayName: PaymentGateway): Promise<PaymentSettings | null> {
    return this.paymentSettingsRepository.findOne({ where: { gatewayName } });
  }

  async update(id: string, updateDto: UpdatePaymentSettingsDto): Promise<PaymentSettings> {
    const settings = await this.findOne(id);
    Object.assign(settings, updateDto);
    const result = await this.paymentSettingsRepository.save(settings);
    await this.invalidateCache();
    return result;
  }

  async remove(id: string): Promise<void> {
    const settings = await this.findOne(id);
    await this.paymentSettingsRepository.remove(settings);
    await this.invalidateCache();
  }

  async validateAmount(gatewayName: PaymentGateway, amount: number): Promise<boolean> {
    const settings = await this.findByGateway(gatewayName);
    
    if (!settings) {
      return true;
    }

    if (amount < settings.minAmount || amount > settings.maxAmount) {
      throw new CustomException(
        MESSAGE_CODES.VALIDATION_ERROR,
        MessageType.ERROR,
        HttpStatus.BAD_REQUEST,
      );
    }

    return true;
  }
}

