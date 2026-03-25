/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CacheService } from '../../core/services/cache.service';
import { PaginatedResult } from '../../core/interfaces/paginated-result.interface';
import { DefaultStatus } from '../../shared/enums/status.enum';
import { CreatePaymentGatewayDto } from './dto/create-payment-gateway.dto';
import { QueryPaymentGatewayDto } from './dto/query-payment-gateway.dto';
import { UpdateConfigDto } from './dto/update-config.dto';
import { UpdatePaymentGatewayDto } from './dto/update-payment-gateway.dto';
import { PaymentGatewayConfig } from './entities/payment-gateway.entity';

@Injectable()
export class PaymentGatewayService {
  private readonly CACHE_TTL = 300;

  constructor(
    @InjectRepository(PaymentGatewayConfig)
    private readonly paymentGatewayRepository: Repository<PaymentGatewayConfig>,
    private readonly cacheService: CacheService,
  ) {}

  private async invalidateCache(): Promise<void> {
    const patterns = ['payment-gateway:*', 'payment-gateways:*'];
    await Promise.all(patterns.map(pattern => 
      this.cacheService.getKeys(pattern).then(keys => 
        Promise.all(keys.map(key => this.cacheService.del(key)))
      )
    ));
  }

  async create(createDto: CreatePaymentGatewayDto): Promise<PaymentGatewayConfig> {
    const gateway = this.paymentGatewayRepository.create(createDto);
    const result = await this.paymentGatewayRepository.save(gateway);
    await this.invalidateCache();
    return result;
  }

  async findAll(query: QueryPaymentGatewayDto): Promise<PaginatedResult<PaymentGatewayConfig>> {
    const cacheKey = `payment-gateways:${JSON.stringify(query)}`;
    let result = await this.cacheService.get<PaginatedResult<PaymentGatewayConfig>>(cacheKey);

    if (!result) {
      const { offset = 0, limit = 10 } = query;
      
      const queryBuilder = this.paymentGatewayRepository
        .createQueryBuilder('gateway')
        .select([
          'gateway.id',
          'gateway.provider',
          'gateway.currency',
          'gateway.status',
          'gateway.isTestMode',
          'gateway.apiEndpoint',
          'gateway.merchantId',
          'gateway.testPublicKey',
          'gateway.livePublicKey',
          'gateway.testSecretKey',
          'gateway.liveSecretKey',
          'gateway.testWebhookSecret',
          'gateway.liveWebhookSecret',
          'gateway.testClientId',
          'gateway.liveClientId',
          'gateway.testClientSecret',
          'gateway.liveClientSecret',
          'gateway.createdAt',
          'gateway.updatedAt'
        ]);

      if (query.status) {
        queryBuilder.andWhere('gateway.status = :status', { status: query.status });
      }

      if (query.keyword) {
        queryBuilder.andWhere(
          '(gateway.provider ILIKE :search OR gateway.merchantId ILIKE :search)',
          { search: `%${query.keyword}%` }
        );
      }

      const [data, total] = await queryBuilder
        .orderBy('gateway.provider', 'ASC')
        .take(limit)
        .skip(offset)
        .getManyAndCount();
      
      result = { data, total };
      await this.cacheService.set(cacheKey, result, this.CACHE_TTL);
    }
    
    return result;
  }

  async findOne(id: string): Promise<PaymentGatewayConfig | null> {
    return this.paymentGatewayRepository.findOne({ where: { id } });
  }

  async update(id: string, updateDto: UpdatePaymentGatewayDto): Promise<PaymentGatewayConfig> {
    await this.paymentGatewayRepository.update(id, updateDto);
    await this.invalidateCache();
    const result = await this.findOne(id);
    return result!;
  }

  async status(id: string, status: DefaultStatus): Promise<PaymentGatewayConfig> {
    await this.paymentGatewayRepository.update(id, { status });
    await this.invalidateCache();
    const result = await this.findOne(id);
    return result!;
  }

  async getConfig(provider: string, isTestMode: boolean = true) {
    const queryBuilder = this.paymentGatewayRepository
      .createQueryBuilder('gateway')
      .where('gateway.provider = :provider AND gateway.status = :status', {
        provider,
        status: DefaultStatus.ACTIVE
      });

    if (isTestMode) {
      queryBuilder.select([
        'gateway.provider',
        'gateway.testPublicKey',
        'gateway.testSecretKey',
        'gateway.testWebhookSecret',
        'gateway.testClientId',
        'gateway.testClientSecret',
        'gateway.apiEndpoint',
        'gateway.merchantId',
        'gateway.currency'
      ]);
    } else {
      queryBuilder.select([
        'gateway.provider',
        'gateway.livePublicKey',
        'gateway.liveSecretKey',
        'gateway.liveWebhookSecret',
        'gateway.liveClientId',
        'gateway.liveClientSecret',
        'gateway.apiEndpoint',
        'gateway.merchantId',
        'gateway.currency'
      ]);
    }

    return queryBuilder.getRawOne();
  }

  async updateConfig(provider: string, updateDto: UpdateConfigDto, isTestMode: boolean = true) {
    const updateFields = isTestMode ? {
      testPublicKey: updateDto.publicKey,
      testSecretKey: updateDto.secretKey,
      testWebhookSecret: updateDto.webhookSecret,
      testClientId: updateDto.clientId,
      testClientSecret: updateDto.clientSecret
    } : {
      livePublicKey: updateDto.publicKey,
      liveSecretKey: updateDto.secretKey,
      liveWebhookSecret: updateDto.webhookSecret,
      liveClientId: updateDto.clientId,
      liveClientSecret: updateDto.clientSecret
    };
    
    await this.paymentGatewayRepository.update({ provider: provider as any }, updateFields);
    await this.invalidateCache();
  }

  async switchMode(provider: string, isTestMode: boolean) {
    await this.paymentGatewayRepository.update({ provider: provider as any }, { isTestMode });
    await this.invalidateCache();
  }

  async getActiveConfig(provider: string) {
    const gateway = await this.paymentGatewayRepository.findOne({ 
      where: { provider: provider as any, status: DefaultStatus.ACTIVE } 
    });
    if (!gateway) return null;
    
    return this.getConfig(provider, gateway.isTestMode);
  }

  async toggleStatus(provider: string, status: DefaultStatus) {
    await this.paymentGatewayRepository.update({ provider: provider as any }, { status });
    await this.invalidateCache();
  }
}