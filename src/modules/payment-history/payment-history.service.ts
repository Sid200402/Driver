/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { PaginatedResult } from '../../core/interfaces/paginated-result.interface';
import { CacheService } from '../../core/services/cache.service';
import { QueryBuilderService, QueryConfig } from '../../core/services/query-builder.service';
import { MESSAGE_CODES } from '../../shared/constants/message-codes';
import { MessageType } from '../../shared/enums/message-type.enum';
import { PaymentStatus } from '../../shared/enums/payment-status.enum';
import { DefaultStatus } from '../../shared/enums/status.enum';
import { CustomException } from '../../shared/exceptions/custom.exception';
import { PaymentGatewayService } from '../payment-gateway/payment-gateway.service';
import { PaymentSettingsService } from '../payment-settings/payment-settings.service';
import { WalletService } from '../wallet/wallet.service';
import { RazorpayUtil } from '../../shared/utils/razorpay.util';
import { CreatePaymentHistoryDto } from './dto/create-payment-history.dto';
import { QueryPaymentHistoryDto } from './dto/query-payment-history.dto';
import { UpdatePaymentHistoryDto } from './dto/update-payment-history.dto';
import { CreateWalletRechargeOrderDto, VerifyWalletRechargeDto } from './dto/wallet-recharge.dto';
import { PaymentHistory } from './entities/payment-history.entity';
import { IPaymentHistoryService } from './interfaces/payment-history-service.interface';
import { PaymentMethod } from '../../shared/enums/payment-method.enum';

@Injectable()
export class PaymentHistoryService implements IPaymentHistoryService {
  private readonly queryConfig: QueryConfig<PaymentHistory> = {
    alias: 'paymentHistory',
    searchFields: [
      'transactionId',
      'gatewayTransactionId',
      'referenceNumber',
      'description',
    ],
    sortableFields: [
      'amount',
      'paymentType',
      'paymentStatus',
      'createdAt',
      'updatedAt',
    ],
    defaultSortField: 'createdAt',
    joins: [
      { relation: 'paymentHistory.account', alias: 'account' },
      { relation: 'paymentHistory.fromAccount', alias: 'fromAccount' },
      { relation: 'paymentHistory.toAccount', alias: 'toAccount' },
      { relation: 'paymentHistory.bankDetail', alias: 'bankDetail' },
      { relation: 'paymentHistory.setting', alias: 'setting' },
    ],
    customFilters: (qb, query: QueryPaymentHistoryDto) => {
      if (query.accountId) {
        qb.andWhere('paymentHistory.accountId = :accountId', {
          accountId: query.accountId,
        });
      }
      if (query.paymentType && query.paymentType !== 'all') {
        qb.andWhere('paymentHistory.paymentType = :paymentType', {
          paymentType: query.paymentType,
        });
      }
      if (query.paymentMethod && query.paymentMethod !== 'all') {
        qb.andWhere('paymentHistory.paymentMethod = :paymentMethod', {
          paymentMethod: query.paymentMethod,
        });
      }
      if (query.paymentStatus && query.paymentStatus !== 'all') {
        qb.andWhere('paymentHistory.paymentStatus = :paymentStatus', {
          paymentStatus: query.paymentStatus,
        });
      }
      if (query.currency && query.currency !== 'all') {
        qb.andWhere('paymentHistory.currency = :currency', {
          currency: query.currency,
        });
      }
      if (query.gatewayName && query.gatewayName !== 'all') {
        qb.andWhere('paymentHistory.gatewayName = :gatewayName', {
          gatewayName: query.gatewayName,
        });
      }
      if (query.fromAccountId) {
        qb.andWhere('paymentHistory.fromAccountId = :fromAccountId', {
          fromAccountId: query.fromAccountId,
        });
      }
      if (query.toAccountId) {
        qb.andWhere('paymentHistory.toAccountId = :toAccountId', {
          toAccountId: query.toAccountId,
        });
      }
    },
  };

  constructor(
    @InjectRepository(PaymentHistory)
    private readonly paymentHistoryRepository: Repository<PaymentHistory>,
    private readonly cacheService: CacheService,
    private readonly queryBuilderService: QueryBuilderService,
    private readonly paymentGatewayService: PaymentGatewayService,
    private readonly paymentSettingsService: PaymentSettingsService,
    private readonly walletService: WalletService,
    private readonly dataSource: DataSource,
  ) {}

  async create(
    createPaymentHistoryDto: CreatePaymentHistoryDto,
  ): Promise<PaymentHistory> {
    // Generate transaction ID in TNS000001 format
    const transactionId = await this.generateTransactionId();
    
    const paymentHistory = this.paymentHistoryRepository.create({
      ...createPaymentHistoryDto,
      transactionId,
    });
    const savedPayment =
      await this.paymentHistoryRepository.save(paymentHistory);
    await this.clearPaymentCache(savedPayment.accountId);
    return savedPayment;
  }

  async findAll(
    query: QueryPaymentHistoryDto,
  ): Promise<PaginatedResult<PaymentHistory>> {
    const cacheKey = `paymentHistory:${JSON.stringify(query)}`;
    const cached =
      await this.cacheService.get<PaginatedResult<PaymentHistory>>(cacheKey);

    if (cached) {
      return cached;
    }

    const { limit = 10, offset = 0 } = query;
    const queryBuilder = this.paymentHistoryRepository
      .createQueryBuilder('payment')
      .leftJoinAndSelect('payment.account', 'account')
      .leftJoinAndSelect('payment.fromAccount', 'fromAccount')
      .leftJoinAndSelect('payment.toAccount', 'toAccount')
      .select([
        'payment.id',
        'payment.amount',
        'payment.currency',
        'payment.paymentType',
        'payment.paymentMethod',
        'payment.paymentStatus',
        'payment.transactionId',
        'payment.gatewayName',
        'payment.description',
        'payment.netAmount',
        'payment.referenceNumber',
        'payment.status',
        'payment.createdAt',
        'payment.updatedAt',
        'account.id',
        'account.email',
        'fromAccount.id',
        'fromAccount.email',
        'toAccount.id',
        'toAccount.email'
      ]);

    if (query.accountId) {
      queryBuilder.andWhere('payment.accountId = :accountId', {
        accountId: query.accountId,
      });
    }
    if (query.paymentType && query.paymentType !== 'all') {
      queryBuilder.andWhere('payment.paymentType = :paymentType', {
        paymentType: query.paymentType,
      });
    }
    if (query.paymentMethod && query.paymentMethod !== 'all') {
      queryBuilder.andWhere('payment.paymentMethod = :paymentMethod', {
        paymentMethod: query.paymentMethod,
      });
    }
    if (query.paymentStatus && query.paymentStatus !== 'all') {
      queryBuilder.andWhere('payment.paymentStatus = :paymentStatus', {
        paymentStatus: query.paymentStatus,
      });
    }
    if (query.currency && query.currency !== 'all') {
      queryBuilder.andWhere('payment.currency = :currency', {
        currency: query.currency,
      });
    }
    if (query.gatewayName && query.gatewayName !== 'all') {
      queryBuilder.andWhere('payment.gatewayName = :gatewayName', {
        gatewayName: query.gatewayName,
      });
    }
    if (query.search) {
      queryBuilder.andWhere(
        '(payment.transactionId ILIKE :search OR payment.referenceNumber ILIKE :search OR payment.description ILIKE :search)',
        { search: `%${query.search}%` }
      );
    }

    const [data, total] = await queryBuilder
      .orderBy('payment.createdAt', 'DESC')
      .take(limit)
      .skip(offset)
      .getManyAndCount();

    const result = { data, total };
    await this.cacheService.set(cacheKey, result, 300);
    return result;
  }

  async findOne(id: string): Promise<PaymentHistory> {
    const cacheKey = `paymentHistory:${id}`;
    const cached = await this.cacheService.get<PaymentHistory>(cacheKey);
    if (cached) {
      return cached;
    }

    const payment = await this.paymentHistoryRepository
      .createQueryBuilder('payment')
      .leftJoinAndSelect('payment.account', 'account')
      .leftJoinAndSelect('payment.fromAccount', 'fromAccount')
      .leftJoinAndSelect('payment.toAccount', 'toAccount')
      .leftJoinAndSelect('payment.bankDetail', 'bankDetail')
      .leftJoinAndSelect('payment.setting', 'setting')
      .select([
        'payment.id',
        'payment.amount',
        'payment.currency',
        'payment.paymentType',
        'payment.paymentMethod',
        'payment.paymentStatus',
        'payment.transactionId',
        'payment.gatewayName',
        'payment.description',
        'payment.netAmount',
        'payment.referenceNumber',
        'payment.status',
        'payment.createdAt',
        'payment.updatedAt',
        'account.id',
        'account.email',
        'fromAccount.id',
        'fromAccount.email',
        'toAccount.id',
        'toAccount.email'
      ])
      .where('payment.id = :id', { id })
      .getOne();

    if (!payment) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    await this.cacheService.set(cacheKey, payment, 300);
    return payment;
  }

  async findByAccount(
    accountId: string,
    query: QueryPaymentHistoryDto,
  ): Promise<PaginatedResult<PaymentHistory>> {
    query.accountId = accountId;
    return this.findAll(query);
  }

  async findByTransactionId(transactionId: string): Promise<PaymentHistory> {
    const cacheKey = `paymentHistory:txn:${transactionId}`;
    const cached = await this.cacheService.get<PaymentHistory>(cacheKey);
    if (cached) {
      return cached;
    }

    const payment = await this.paymentHistoryRepository
      .createQueryBuilder('payment')
      .leftJoinAndSelect('payment.account', 'account')
      .leftJoinAndSelect('payment.fromAccount', 'fromAccount')
      .leftJoinAndSelect('payment.toAccount', 'toAccount')
      .leftJoinAndSelect('payment.bankDetail', 'bankDetail')
      .leftJoinAndSelect('payment.setting', 'setting')
      .select([
        'payment.id',
        'payment.amount',
        'payment.currency',
        'payment.paymentType',
        'payment.paymentMethod',
        'payment.paymentMode',
        'payment.paymentStatus',
        'payment.transactionId',
        'payment.gatewayName',
        'payment.description',
        'payment.netAmount',
        'payment.referenceNumber',
        'payment.status',
        'payment.createdAt',
        'payment.updatedAt',
        'account.id',
        'account.email',
        'fromAccount.id',
        'fromAccount.email',
        'toAccount.id',
        'toAccount.email'
      ])
      .where('payment.transactionId = :transactionId', { transactionId })
      .getOne();

    if (!payment) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    await this.cacheService.set(cacheKey, payment, 300);
    return payment;
  }

  async updatePaymentStatus(
    id: string,
    paymentStatus: PaymentStatus,
    updatedBy: string,
  ): Promise<PaymentHistory> {
    const payment = await this.paymentHistoryRepository.findOne({
      where: { id },
    });
    if (!payment) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    payment.paymentStatus = paymentStatus;
    payment.updatedBy = updatedBy;
    if (paymentStatus === PaymentStatus.SUCCESS) {
      payment.processedAt = new Date();
    }
    const updatedPayment = await this.paymentHistoryRepository.save(payment);
    await this.clearPaymentCache(updatedPayment.accountId, id);
    return updatedPayment;
  }

  async update(
    id: string,
    updatePaymentHistoryDto: UpdatePaymentHistoryDto,
  ): Promise<PaymentHistory> {
    const payment = await this.paymentHistoryRepository.findOne({
      where: { id },
    });
    if (!payment) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    Object.assign(payment, updatePaymentHistoryDto);
    const updatedPayment = await this.paymentHistoryRepository.save(payment);
    await this.clearPaymentCache(updatedPayment.accountId, id);
    return updatedPayment;
  }

  async status(
    id: string,
    status: DefaultStatus,
    updatedBy: string,
  ): Promise<PaymentHistory> {
    const payment = await this.paymentHistoryRepository.findOne({
      where: { id },
    });
    if (!payment) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    payment.status = status;
    payment.updatedBy = updatedBy;
    const updatedPayment = await this.paymentHistoryRepository.save(payment);
    await this.clearPaymentCache(updatedPayment.accountId, id);
    return updatedPayment;
  }

  async getTransactionStats() {
    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    const sixtyDaysAgo = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);

    const currentTotal = await this.paymentHistoryRepository
      .createQueryBuilder('payment')
      .where('payment.createdAt >= :start', { start: thirtyDaysAgo })
      .getCount();

    const previousTotal = await this.paymentHistoryRepository
      .createQueryBuilder('payment')
      .where('payment.createdAt >= :start AND payment.createdAt < :end', { start: sixtyDaysAgo, end: thirtyDaysAgo })
      .getCount();

    const currentSuccessful = await this.paymentHistoryRepository
      .createQueryBuilder('payment')
      .where('payment.paymentStatus = :status AND payment.createdAt >= :start', { status: PaymentStatus.SUCCESS, start: thirtyDaysAgo })
      .getCount();

    const previousSuccessful = await this.paymentHistoryRepository
      .createQueryBuilder('payment')
      .where('payment.paymentStatus = :status AND payment.createdAt >= :start AND payment.createdAt < :end', { status: PaymentStatus.SUCCESS, start: sixtyDaysAgo, end: thirtyDaysAgo })
      .getCount();

    const currentFailed = await this.paymentHistoryRepository
      .createQueryBuilder('payment')
      .where('payment.paymentStatus = :status AND payment.createdAt >= :start', { status: PaymentStatus.FAILED, start: thirtyDaysAgo })
      .getCount();

    const previousFailed = await this.paymentHistoryRepository
      .createQueryBuilder('payment')
      .where('payment.paymentStatus = :status AND payment.createdAt >= :start AND payment.createdAt < :end', { status: PaymentStatus.FAILED, start: sixtyDaysAgo, end: thirtyDaysAgo })
      .getCount();

    const currentPending = await this.paymentHistoryRepository
      .createQueryBuilder('payment')
      .where('payment.paymentStatus = :status AND payment.createdAt >= :start', { status: PaymentStatus.PENDING, start: thirtyDaysAgo })
      .getCount();

    const previousPending = await this.paymentHistoryRepository
      .createQueryBuilder('payment')
      .where('payment.paymentStatus = :status AND payment.createdAt >= :start AND payment.createdAt < :end', { status: PaymentStatus.PENDING, start: sixtyDaysAgo, end: thirtyDaysAgo })
      .getCount();

    const calculateChange = (current: number, previous: number): string => {
      if (previous === 0) return current > 0 ? '+100%' : '0%';
      const change = ((current - previous) / previous) * 100;
      return `${change >= 0 ? '+' : ''}${change.toFixed(1)}%`;
    };

    return {
      total: { count: currentTotal, change: calculateChange(currentTotal, previousTotal) },
      successful: { count: currentSuccessful, change: calculateChange(currentSuccessful, previousSuccessful) },
      failed: { count: currentFailed, change: calculateChange(currentFailed, previousFailed) },
      pending: { count: currentPending, change: calculateChange(currentPending, previousPending) }
    };
  }

  async getGatewayConfig(provider: string, isTestMode: boolean = true) {
    return await this.paymentGatewayService.getConfig(provider, isTestMode);
  }

  private async generateTransactionId(): Promise<string> {
    const count = await this.paymentHistoryRepository.count();
    return `TNS${String(count + 1).padStart(6, '0')}`;
  }

  private async clearPaymentCache(
    accountId: string,
    paymentId?: string,
  ): Promise<void> {
    const patterns: string[] = [
      'paymentHistory:list:*',
      `paymentHistory:account:${accountId}:*`,
    ];

    if (paymentId) {
      patterns.push(`paymentHistory:${paymentId}`, `paymentHistory:txn:*`);
    }

    for (const pattern of patterns) {
      const keys: string[] = await this.cacheService.getKeys(pattern);
      for (const key of keys) {
        await this.cacheService.del(key);
      }
    }
  }

  async createWalletRechargeOrder(dto: CreateWalletRechargeOrderDto) {
    const settings = await this.paymentSettingsService.findByGateway(dto.gateway);
    if (settings) {
      await this.paymentSettingsService.validateAmount(dto.gateway, dto.amount);
    }

    const gatewayConfig = await this.paymentGatewayService.findOne(dto.gateway as any);
    if (!gatewayConfig) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    const keyId = gatewayConfig.isTestMode ? gatewayConfig.testPublicKey : gatewayConfig.livePublicKey;
    const keySecret = gatewayConfig.isTestMode ? gatewayConfig.testSecretKey : gatewayConfig.liveSecretKey;

    const razorpay = RazorpayUtil.createInstance(keyId, keySecret);
    const razorpayOrder = await razorpay.orders.create({
      amount: Math.round(dto.amount * 100),
      currency: gatewayConfig.currency,
      receipt: `wallet_${Date.now()}`,
    });

    return {
      razorpayOrderId: razorpayOrder.id,
      amount: dto.amount,
      currency: gatewayConfig.currency,
      key: keyId,
      testMode: gatewayConfig.isTestMode,
    };
  }

  async verifyAndRechargeWallet(dto: VerifyWalletRechargeDto) {
    const gatewayConfig = await this.paymentGatewayService.findOne(dto.gateway as any);
    if (!gatewayConfig) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    const keySecret = gatewayConfig.isTestMode ? gatewayConfig.testSecretKey : gatewayConfig.liveSecretKey;
    const isValid = RazorpayUtil.verifySignature(dto.razorpayOrderId, dto.razorpayPaymentId, dto.razorpaySignature, keySecret);

    if (!isValid) {
      throw new CustomException(MESSAGE_CODES.VALIDATION_ERROR, MessageType.ERROR, HttpStatus.BAD_REQUEST);
    }

    const existing = await this.paymentHistoryRepository.findOne({
      where: { gatewayTransactionId: dto.razorpayPaymentId }
    });
    if (existing) {
      throw new CustomException(MESSAGE_CODES.VALIDATION_ERROR, MessageType.ERROR, HttpStatus.CONFLICT);
    }

    const wallet = await this.walletService.recharge({
      accountId: dto.accountId,
      amount: dto.amount,
      paymentMethod: PaymentMethod.UPI,
      paymentGateway: dto.gateway,
      gatewayTransactionId: dto.razorpayPaymentId,
      referenceId: dto.razorpayOrderId,
      description: 'Wallet recharge via Razorpay'
    });

    return { wallet, message: 'Wallet recharged successfully' };
  }

  async handleWebhook(body: any, signature: string, gateway: string) {
    const settings = await this.paymentSettingsService.findByGateway(gateway as any);
    if (!settings?.enableWebhookEvents) {
      return { message: 'Webhook disabled' };
    }

    const gatewayConfig = await this.paymentGatewayService.findOne(gateway as any);
    if (!gatewayConfig) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    const webhookSecret = gatewayConfig.isTestMode ? gatewayConfig.testWebhookSecret : gatewayConfig.liveWebhookSecret;
    const isValid = RazorpayUtil.verifyWebhookSignature(JSON.stringify(body), signature, webhookSecret);

    if (!isValid) {
      throw new CustomException(MESSAGE_CODES.VALIDATION_ERROR, MessageType.ERROR, HttpStatus.UNAUTHORIZED);
    }

    if (body.event === 'payment.captured') {
      const payment = body.payload.payment.entity;
      const existing = await this.paymentHistoryRepository.findOne({
        where: { gatewayTransactionId: payment.id }
      });

      if (!existing && payment.notes?.accountId) {
        await this.walletService.recharge({
          accountId: payment.notes.accountId,
          amount: payment.amount / 100,
          paymentMethod: payment.method?.toUpperCase(),
          paymentGateway: gateway as any,
          gatewayTransactionId: payment.id,
          referenceId: payment.order_id,
          description: 'Wallet recharge via webhook'
        });
      }
    }

    return { message: 'Webhook processed' };
  }
}
