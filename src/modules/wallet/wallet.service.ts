/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable, HttpStatus, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, Brackets, In } from 'typeorm';
import Razorpay from 'razorpay';
import { MESSAGE_CODES } from '../../shared/constants/message-codes';
import { MessageType } from '../../shared/enums/message-type.enum';
import { WalletTransactionType } from '../../shared/enums/wallet-transaction-type.enum';
import { PaymentType } from '../../shared/enums/payment-type.enum';
import { PaymentStatus } from '../../shared/enums/payment-status.enum';
import { PaymentMethod } from '../../shared/enums/payment-method.enum';
import { DefaultStatus } from '../../shared/enums/status.enum';
import { NotificationType, NotificationCategory, NotificationPriority } from '../../shared/enums/notification.enum';
import { CustomException } from '../../shared/exceptions/custom.exception';
import { PaymentHistory } from '../payment-history/entities/payment-history.entity';
import { PaymentGatewayService } from '../payment-gateway/payment-gateway.service';
import { EmailService } from '../email/email.service';
import { NotificationsService } from '../notifications/notifications.service';
import { FirebaseService } from '../../core/services/firebase.service';
import { ISettingsService } from '../settings/interfaces/settings-service.interface';
import { Account } from '../account/entities/account.entity';
import { Driver } from '../drivers/entities/driver.entity';
import { DriverService } from '../drivers/entities/driver-service.entity';
import { WalletThreshold } from '../wallet-threshold/entities/wallet-threshold.entity';
import { DeductWalletDto } from './dto/deduct-wallet.dto';
import { QueryWalletTransactionDto } from './dto/query-wallet-transaction.dto';
import { QueryWalletDto } from './dto/query-wallet.dto';
import { RechargeWalletDto } from './dto/recharge-wallet.dto';
import { RefundWalletDto } from './dto/refund-wallet.dto';
import { CreatePaymentOrderDto, VerifyPaymentDto } from './dto/payment-order.dto';
import { Wallet } from './entities/wallet.entity';
import { WalletTransaction } from './entities/wallet-transaction.entity';
import { IWalletService } from './interfaces/wallet-service.interface';
import { WalletGateway } from './wallet.gateway';
import { LiveDashboardService } from '../live-dashboard/live-dashboard.service';
import { EmailTemplateType } from 'src/shared/enums/email.enum';
import { AmountUtil } from '../../shared/utils/amount.util';

@Injectable()
export class WalletService implements IWalletService {
  constructor(
    @InjectRepository(Wallet)
    private readonly walletRepository: Repository<Wallet>,
    @InjectRepository(WalletTransaction)
    private readonly transactionRepository: Repository<WalletTransaction>,
    @InjectRepository(PaymentHistory)
    private readonly paymentHistoryRepository: Repository<PaymentHistory>,
    @InjectRepository(Account)
    private readonly accountRepository: Repository<Account>,
    @InjectRepository(Driver)
    private readonly driverRepository: Repository<Driver>,
    @InjectRepository(DriverService)
    private readonly driverServiceRepository: Repository<DriverService>,
    @InjectRepository(WalletThreshold)
    private readonly walletThresholdRepository: Repository<WalletThreshold>,
    private readonly paymentGatewayService: PaymentGatewayService,
    private readonly emailService: EmailService,
    private readonly notificationsService: NotificationsService,
    private readonly firebaseService: FirebaseService,
    @Inject('ISettingsService')
    private readonly settingsService: ISettingsService,
    private readonly dataSource: DataSource,
    private readonly walletGateway: WalletGateway,
    private readonly liveDashboardService: LiveDashboardService,
  ) {}

  async getOrCreateWallet(accountId: string): Promise<Wallet> {
    let wallet = await this.walletRepository.findOne({ where: { accountId } });
    if (!wallet) {
      wallet = this.walletRepository.create({ accountId, balance: 0 });
      wallet = await this.walletRepository.save(wallet);
    }
    return wallet;
  }

  async getBalance(accountId: string): Promise<{ balance: number; accountId: string }> {
    const wallet = await this.getOrCreateWallet(accountId);
    return { balance: Number(wallet.balance), accountId };
  }

  async getAllBalances(query: QueryWalletDto): Promise<{ data: any[]; total: number }> {
    const { limit = 10, offset = 0, search, status, accountId } = query;
    
    try {
      let queryBuilder = this.walletRepository
        .createQueryBuilder('wallet')
        .leftJoin('wallet.account', 'account')
        .leftJoin('drivers', 'driver', 'driver.accountId = account.id')
        .leftJoin('user_details', 'user', 'user.accountId = account.id')
        .select([
          'wallet.id',
          'wallet.accountId',
          'wallet.balance',
          'wallet.totalRecharged',
          'wallet.totalDeducted',
          'wallet.lastRechargeDate',
          'wallet.status',
          'account.id',
          'account.email',
          'account.phoneNumber',
          'account.userId',
          'account.roles',
          'driver.id',
          'driver.name',
          'driver.selfieUrl',
          'driver.gender',
          'driver.dateOfBirth',
          'driver.rating',
          'driver.totalRides',
          'user.id',
          'user.firstName',
          'user.lastName',
          'user.profilePicture',
          'user.gender',
          'user.dateOfBirth',
          'user.totalRides'
        ]);

      if (status) {
        queryBuilder.andWhere('wallet.status = :status', { status });
      }
      if (accountId) {
        queryBuilder.andWhere('wallet.accountId = :accountId', { accountId });
      }
      if (search) {
        queryBuilder.andWhere(new Brackets((qb) => {
          qb.where('driver.name LIKE :search', { search: `%${search}%` })
            .orWhere('user.firstName LIKE :search', { search: `%${search}%` })
            .orWhere('user.lastName LIKE :search', { search: `%${search}%` })
            .orWhere('account.email LIKE :search', { search: `%${search}%` })
            .orWhere('account.phoneNumber LIKE :search', { search: `%${search}%` })
            .orWhere('account.userId LIKE :search', { search: `%${search}%` });
        }));
      }

      const total = await queryBuilder.getCount();
      const rawData = await queryBuilder
        .orderBy('wallet.balance', 'DESC')
        .offset(offset)
        .limit(limit)
        .getRawMany();
      
      return { data: rawData, total };
      
    } catch (error) {
      throw error;
    }
  }

  async getWalletStats(): Promise<any> {
    const totalBalanceResult = await this.walletRepository.createQueryBuilder('wallet').select('SUM(wallet.balance)', 'totalBalance').getRawOne();
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const todayRechargesResult = await this.transactionRepository.createQueryBuilder('transaction')
      .select('SUM(transaction.amount)', 'totalAmount').addSelect('COUNT(transaction.id)', 'count')
      .where('transaction.type = :type', { type: WalletTransactionType.RECHARGE }).andWhere('transaction.transactionDate >= :today', { today }).getRawOne();
    const todayDeductionsResult = await this.transactionRepository.createQueryBuilder('transaction')
      .select('SUM(transaction.amount)', 'totalAmount').addSelect('COUNT(transaction.id)', 'count')
      .where('transaction.type = :type', { type: WalletTransactionType.DEDUCTION }).andWhere('transaction.transactionDate >= :today', { today }).getRawOne();
    return {
      totalWalletBalance: Number(totalBalanceResult?.totalBalance || 0),
      todayRecharges: { amount: Number(todayRechargesResult?.totalAmount || 0), count: Number(todayRechargesResult?.count || 0) },
      todayDeductions: { amount: Number(todayDeductionsResult?.totalAmount || 0), count: Number(todayDeductionsResult?.count || 0) }
    };
  }

  async getDriverThreshold(accountId: string): Promise<any> {
    const driver = await this.driverRepository.findOne({ where: { accountId } });
    if (!driver) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    const driverServices = await this.driverServiceRepository.find({ where: { driverId: driver.id } });
    const serviceTypeIds = driverServices.map(ds => ds.serviceTypeId);

    if (serviceTypeIds.length === 0) {
      const wallet = await this.getBalance(accountId);
      return { currentBalance: wallet.balance, minimumBalance: 0, isAboveThreshold: true, thresholds: [] };
    }

    const thresholds = await this.walletThresholdRepository.find({
      where: { serviceTypeId: In(serviceTypeIds), status: DefaultStatus.ACTIVE },
      relations: ['serviceType']
    });

    const maxThreshold = thresholds.reduce((max, t) => Number(t.minimumBalance) > max ? Number(t.minimumBalance) : max, 0);
    const wallet = await this.getBalance(accountId);

    return {
      currentBalance: wallet.balance,
      minimumBalance: maxThreshold,
      isAboveThreshold: wallet.balance >= maxThreshold,
      thresholds: thresholds.map(t => ({
        serviceType: t.serviceType?.name,
        minimumBalance: Number(t.minimumBalance),
        description: t.description
      }))
    };
  }

  async createPaymentOrder(accountId: string, dto: CreatePaymentOrderDto): Promise<any> {
    const gateway = await this.paymentGatewayService.getActiveConfig(dto.paymentGateway);
    if (!gateway) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    const razorpay = new Razorpay({
      key_id: gateway.gateway_testPublicKey || gateway.gateway_livePublicKey,
      key_secret: gateway.gateway_testSecretKey || gateway.gateway_liveSecretKey,
    });

    const razorpayOrder = await razorpay.orders.create({
      amount: dto.amount * 100,
      currency: gateway.gateway_currency || 'INR',
      receipt: `rcpt_${Date.now()}`,
    });
    
    const paymentHistory = this.paymentHistoryRepository.create({
      accountId,
      amount: dto.amount,
      netAmount: dto.amount,
      paymentType: PaymentType.DEPOSIT,
      paymentMethod: PaymentMethod.UPI,
      paymentStatus: PaymentStatus.PENDING,
      gatewayName: dto.paymentGateway,
      transactionId: razorpayOrder.id,
      description: dto.description || 'Wallet recharge',
    });
    await this.paymentHistoryRepository.save(paymentHistory);

    return {
      orderId: razorpayOrder.id,
      amount: dto.amount,
      currency: gateway.gateway_currency || 'INR',
      paymentGateway: dto.paymentGateway,
      description: dto.description || 'Wallet recharge',
      paymentHistoryId: paymentHistory.id,
      key: gateway.gateway_testPublicKey || gateway.gateway_livePublicKey,
    };
  }

  async verifyAndCompleteRecharge(accountId: string, dto: VerifyPaymentDto): Promise<any> {
    const paymentHistory = await this.paymentHistoryRepository.findOne({
      where: { transactionId: dto.orderId, accountId }
    });

    if (!paymentHistory) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    if (paymentHistory.paymentStatus === PaymentStatus.SUCCESS) {
      throw new CustomException(
        { code: 'ALREADY_PROCESSED', message: 'Payment already processed' },
        MessageType.ERROR,
        HttpStatus.CONFLICT
      );
    }

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const wallet = await this.getOrCreateWallet(accountId);
      const balanceBefore = Number(wallet.balance);
      const balanceAfter = balanceBefore + Number(paymentHistory.amount);

      wallet.balance = balanceAfter;
      wallet.totalRecharged = Number(wallet.totalRecharged) + Number(paymentHistory.amount);
      wallet.lastRechargeDate = new Date();
      await queryRunner.manager.save(wallet);

      const transaction = this.transactionRepository.create({
        walletId: wallet.id,
        accountId,
        amount: Number(paymentHistory.amount),
        type: WalletTransactionType.RECHARGE,
        balanceBefore,
        balanceAfter,
        description: paymentHistory.description,
        referenceId: dto.orderId
      });
      await queryRunner.manager.save(transaction);

      paymentHistory.paymentStatus = PaymentStatus.SUCCESS;
      paymentHistory.gatewayTransactionId = dto.paymentId;
      paymentHistory.signature = dto.signature;
      paymentHistory.processedAt = new Date();
      await queryRunner.manager.save(paymentHistory);

      await queryRunner.commitTransaction();

      // Send notifications after successful recharge
      await this.sendRechargeNotifications(accountId, Number(paymentHistory.amount), balanceAfter, 'Online payment', dto.orderId);

      const account = await this.accountRepository.findOne({ where: { id: accountId } });
      if (account?.email) {
        this.emailService.sendTemplateEmail(EmailTemplateType.PAYMENT_SUCCESSFUL, account.email, {
          customerName: account.userId || 'Customer',
          amount: paymentHistory.amount,
          transactionId: dto.orderId,
          paymentMethod: 'Online',
          paymentDate: new Date().toLocaleString()
        }).catch(() => {});
      }

      this.walletGateway.emitWalletTransaction(accountId, transaction);
      this.walletGateway.emitWalletBalance(accountId, { balance: balanceAfter, accountId });

      const accountData = await this.accountRepository.findOne({ 
        where: { id: accountId },
        relations: ['driver', 'userDetail'],
        select: ['id', 'userId', 'email', 'roles']
      });
      
      const name = accountData?.roles === 'DRIVER' 
        ? accountData?.driver?.name 
        : `${accountData?.userDetail?.firstName || ''} ${accountData?.userDetail?.lastName || ''}`.trim();
      
      this.liveDashboardService.notifyWalletTransaction({
        id: transaction.id,
        accountId: transaction.accountId,
        amount: transaction.amount,
        type: transaction.type,
        balanceBefore: transaction.balanceBefore,
        balanceAfter: transaction.balanceAfter,
        description: transaction.description,
        transactionDate: transaction.transactionDate,
        account: {
          userId: accountData?.userId,
          email: accountData?.email,
          roles: accountData?.roles,
          name: name || 'Unknown'
        }
      });

      return {
        success: true,
        balance: balanceAfter,
        transactionId: dto.orderId,
        amount: paymentHistory.amount
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async handlePaymentWebhook(gateway: string, payload: any): Promise<void> {
  }

  async recharge(rechargeDto: RechargeWalletDto): Promise<Wallet> {
    if (rechargeDto.gatewayTransactionId) {
      const existing = await this.paymentHistoryRepository.findOne({
        where: { gatewayTransactionId: rechargeDto.gatewayTransactionId }
      });
      if (existing) {
        throw new CustomException(MESSAGE_CODES.VALIDATION_ERROR, MessageType.ERROR, HttpStatus.CONFLICT);
      }
    }

    let settings: any = null;
    if (rechargeDto.paymentGateway) {
      settings = await this.paymentGatewayService.getActiveConfig(rechargeDto.paymentGateway);
    }
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const wallet = await this.getOrCreateWallet(rechargeDto.accountId);
      const balanceBefore = Number(wallet.balance);
      const balanceAfter = balanceBefore + rechargeDto.amount;
      wallet.balance = balanceAfter;
      wallet.totalRecharged = Number(wallet.totalRecharged) + rechargeDto.amount;
      wallet.lastRechargeDate = new Date();
      await queryRunner.manager.save(wallet);
      const transactionCount = await this.paymentHistoryRepository.count();
      const transactionId = `TNS${String(transactionCount + 1).padStart(6, '0')}`;
      const transaction = this.transactionRepository.create({
        walletId: wallet.id, accountId: rechargeDto.accountId, amount: rechargeDto.amount,
        type: WalletTransactionType.RECHARGE, balanceBefore, balanceAfter,
        description: rechargeDto.description || 'Wallet recharge', referenceId: transactionId
      });
      await queryRunner.manager.save(transaction);
      const paymentHistory = this.paymentHistoryRepository.create({
        accountId: rechargeDto.accountId, amount: rechargeDto.amount, netAmount: rechargeDto.amount,
        paymentType: PaymentType.DEPOSIT, paymentMethod: rechargeDto.paymentMethod, paymentStatus: PaymentStatus.SUCCESS,
        gatewayName: rechargeDto.paymentGateway, gatewayTransactionId: rechargeDto.gatewayTransactionId,
        transactionId, description: rechargeDto.description || 'Wallet recharge',
        referenceNumber: rechargeDto.referenceId, processedAt: new Date()
      });
      await queryRunner.manager.save(paymentHistory);
      await queryRunner.commitTransaction();

      // Send notifications after successful recharge
      await this.sendRechargeNotifications(rechargeDto.accountId, rechargeDto.amount, balanceAfter, rechargeDto.paymentMethod || 'Manual', transactionId);

      if (settings?.sendEmailNotifications) {
        const account = await this.accountRepository.findOne({ where: { id: rechargeDto.accountId } });
        if (account?.email) {
          this.emailService.sendTemplateEmail(EmailTemplateType.PAYMENT_SUCCESSFUL, account.email, {
            customerName: account.userId || 'Customer',
            amount: rechargeDto.amount,
            transactionId,
            paymentMethod: rechargeDto.paymentMethod,
            paymentDate: new Date().toLocaleString()
          }).catch(() => {});
        }
      }

      this.walletGateway.emitWalletTransaction(rechargeDto.accountId, transaction);
      this.walletGateway.emitWalletBalance(rechargeDto.accountId, { balance: balanceAfter, accountId: rechargeDto.accountId });
      this.walletGateway.emitAllWalletTransactions(transaction);

      const accountData = await this.accountRepository.findOne({ 
        where: { id: rechargeDto.accountId },
        relations: ['driver', 'userDetail'],
        select: ['id', 'userId', 'email', 'roles']
      });
      
      const name = accountData?.roles === 'DRIVER' 
        ? accountData?.driver?.name 
        : `${accountData?.userDetail?.firstName || ''} ${accountData?.userDetail?.lastName || ''}`.trim();
      
      this.liveDashboardService.notifyWalletTransaction({
        id: transaction.id,
        accountId: transaction.accountId,
        amount: transaction.amount,
        type: transaction.type,
        balanceBefore: transaction.balanceBefore,
        balanceAfter: transaction.balanceAfter,
        description: transaction.description,
        transactionDate: transaction.transactionDate,
        account: {
          userId: accountData?.userId,
          email: accountData?.email,
          roles: accountData?.roles,
          name: name || 'Unknown'
        }
      });
      return wallet;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async deduct(deductDto: DeductWalletDto): Promise<Wallet> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const wallet = await this.getOrCreateWallet(deductDto.accountId);
      const balanceBefore = Number(wallet.balance);
      if (balanceBefore < deductDto.amount) throw new CustomException(MESSAGE_CODES.VALIDATION_ERROR, MessageType.ERROR, HttpStatus.BAD_REQUEST);
      const balanceAfter = balanceBefore - deductDto.amount;
      wallet.balance = balanceAfter;
      wallet.totalDeducted = Number(wallet.totalDeducted) + deductDto.amount;
      await queryRunner.manager.save(wallet);
      const transaction = this.transactionRepository.create({
        walletId: wallet.id, accountId: deductDto.accountId, amount: deductDto.amount,
        type: WalletTransactionType.DEDUCTION, balanceBefore, balanceAfter,
        description: deductDto.description || 'Wallet deduction', referenceId: deductDto.referenceId
      });
      await queryRunner.manager.save(transaction);
      await queryRunner.commitTransaction();
      
      // Send notifications after successful deduction
      await this.sendDeductionNotifications(deductDto.accountId, deductDto.amount, balanceAfter, deductDto.description || 'Wallet deduction', deductDto.referenceId);
      
      this.walletGateway.emitWalletTransaction(deductDto.accountId, transaction);
      this.walletGateway.emitWalletBalance(deductDto.accountId, { balance: balanceAfter, accountId: deductDto.accountId });
      this.walletGateway.emitAllWalletTransactions(transaction);

      const accountData = await this.accountRepository.findOne({ 
        where: { id: deductDto.accountId },
        relations: ['driver', 'userDetail'],
        select: ['id', 'userId', 'email', 'roles']
      });
      
      const name = accountData?.roles === 'DRIVER' 
        ? accountData?.driver?.name 
        : `${accountData?.userDetail?.firstName || ''} ${accountData?.userDetail?.lastName || ''}`.trim();
      
      this.liveDashboardService.notifyWalletTransaction({
        id: transaction.id,
        accountId: transaction.accountId,
        amount: transaction.amount,
        type: transaction.type,
        balanceBefore: transaction.balanceBefore,
        balanceAfter: transaction.balanceAfter,
        description: transaction.description,
        transactionDate: transaction.transactionDate,
        account: {
          userId: accountData?.userId,
          email: accountData?.email,
          roles: accountData?.roles,
          name: name || 'Unknown'
        }
      });
      return wallet;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async refund(refundDto: RefundWalletDto): Promise<Wallet> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    
    try {
      const wallet = await this.getOrCreateWallet(refundDto.accountId);
      const balanceBefore = Number(wallet.balance);
      const balanceAfter = balanceBefore + refundDto.amount;
      
      wallet.balance = balanceAfter;
      await queryRunner.manager.save(wallet);
      
      const transaction = this.transactionRepository.create({
        walletId: wallet.id,
        accountId: refundDto.accountId,
        amount: refundDto.amount,
        type: WalletTransactionType.REFUND,
        balanceBefore,
        balanceAfter,
        description: refundDto.description,
        referenceId: refundDto.referenceId
      });
      await queryRunner.manager.save(transaction);
      
      await queryRunner.commitTransaction();
      
      // Send refund notifications
      await this.sendRefundNotifications(
        refundDto.accountId, 
        refundDto.amount, 
        balanceAfter, 
        refundDto.description,
        refundDto.referenceId,
        refundDto.refundReason
      );
      
      this.walletGateway.emitWalletTransaction(refundDto.accountId, transaction);
      this.walletGateway.emitWalletBalance(refundDto.accountId, { balance: balanceAfter, accountId: refundDto.accountId });
      this.walletGateway.emitAllWalletTransactions(transaction);
      
      const accountData = await this.accountRepository.findOne({ 
        where: { id: refundDto.accountId },
        relations: ['driver', 'userDetail'],
        select: ['id', 'userId', 'email', 'roles']
      });
      
      const name = accountData?.roles === 'DRIVER' 
        ? accountData?.driver?.name 
        : `${accountData?.userDetail?.firstName || ''} ${accountData?.userDetail?.lastName || ''}`.trim();
      
      this.liveDashboardService.notifyWalletTransaction({
        id: transaction.id,
        accountId: transaction.accountId,
        amount: transaction.amount,
        type: transaction.type,
        balanceBefore: transaction.balanceBefore,
        balanceAfter: transaction.balanceAfter,
        description: transaction.description,
        transactionDate: transaction.transactionDate,
        account: {
          userId: accountData?.userId,
          email: accountData?.email,
          roles: accountData?.roles,
          name: name || 'Unknown'
        }
      });
      
      return wallet;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async getDriverEarnings(accountId: string, query: QueryWalletTransactionDto): Promise<any> {
    const { startDate, endDate } = query;
    
    const qb = this.dataSource
      .createQueryBuilder()
      .select('r.id', 'rideId')
      .addSelect('r.rideId', 'rideNumber')
      .addSelect('r.actualFare', 'totalFare')
      .addSelect('r.commissionAmount', 'commission')
      .addSelect('r.driverEarnings', 'earnings')
      .addSelect('r.completedAt', 'completedAt')
      .addSelect('r.status', 'rideStatus')
      .addSelect('u.firstName', 'userFirstName')
      .addSelect('u.lastName', 'userLastName')
      .addSelect('st.name', 'serviceType')
      .addSelect('vt.name', 'vehicleName')
      .addSelect('tt.type', 'transmission')
      .from('rides', 'r')
      .leftJoin('user_details', 'u', 'r.userAccountId = u.accountId')
      .leftJoin('service_types', 'st', 'r.serviceId = st.id')
      .leftJoin('vehicle_types', 'vt', 'r.vehicleTypeId = vt.id')
      .leftJoin('transmission_types', 'tt', 'r.transmissionTypeId = tt.id')
      .where('r.driverAccountId = :accountId', { accountId })
      .andWhere('r.status = :status', { status: 'COMPLETED' });

    if (startDate) qb.andWhere('r.completedAt >= :startDate', { startDate });
    if (endDate) qb.andWhere('r.completedAt <= :endDate', { endDate });

    const rides = await qb.orderBy('r.completedAt', 'DESC').getRawMany();
    
    const totalEarnings = rides.reduce((sum, r) => sum + Number(r.earnings || 0), 0);
    const totalCommission = rides.reduce((sum, r) => sum + Number(r.commission || 0), 0);
    const totalFare = rides.reduce((sum, r) => sum + Number(r.totalFare || 0), 0);

    return {
      totalEarnings,
      totalCommission,
      totalFare,
      totalRides: rides.length,
      rides: rides.map(r => ({
        rideId: r.rideId,
        rideNumber: r.rideNumber,
        totalFare: Number(r.totalFare || 0),
        commission: Number(r.commission || 0),
        earnings: Number(r.earnings || 0),
        completedAt: r.completedAt,
        rideStatus: r.rideStatus,
        userName: `${r.userFirstName || ''} ${r.userLastName || ''}`.trim() || 'N/A',
        serviceType: r.serviceType,
        vehicleName: r.vehicleName,
        transmission: r.transmission
      }))
    };
  }

  async getDriverCommissions(accountId: string, query: QueryWalletTransactionDto): Promise<any> {
    const { startDate, endDate, limit = 20, offset = 0 } = query;
    
    const qb = this.dataSource
      .createQueryBuilder()
      .select('r.id', 'rideId')
      .addSelect('r.rideId', 'rideNumber')
      .addSelect('r.actualFare', 'totalFare')
      .addSelect('r.commissionAmount', 'commission')
      .addSelect('r.driverEarnings', 'earnings')
      .addSelect('r.completedAt', 'completedAt')
      .addSelect('r.status', 'rideStatus')
      .addSelect('u.firstName', 'userFirstName')
      .addSelect('u.lastName', 'userLastName')
      .addSelect('st.name', 'serviceType')
      .addSelect('vt.name', 'vehicleName')
      .addSelect('tt.type', 'transmission')
      .from('rides', 'r')
      .leftJoin('user_details', 'u', 'r.userAccountId = u.accountId')
      .leftJoin('service_types', 'st', 'r.serviceId = st.id')
      .leftJoin('vehicle_types', 'vt', 'r.vehicleTypeId = vt.id')
      .leftJoin('transmission_types', 'tt', 'r.transmissionTypeId = tt.id')
      .where('r.driverAccountId = :accountId', { accountId })
      .andWhere('r.status = :status', { status: 'COMPLETED' });

    if (startDate) qb.andWhere('r.completedAt >= :startDate', { startDate });
    if (endDate) qb.andWhere('r.completedAt <= :endDate', { endDate });

    const total = await qb.getCount();
    const rides = await qb.orderBy('r.completedAt', 'DESC').limit(limit).offset(offset).getRawMany();
    
    const totalCommission = rides.reduce((sum, r) => sum + Number(r.commission || 0), 0);

    return {
      totalCommission,
      total,
      commissions: rides.map(r => ({
        rideId: r.rideId,
        rideNumber: r.rideNumber,
        totalFare: Number(r.totalFare || 0),
        commission: Number(r.commission || 0),
        earnings: Number(r.earnings || 0),
        serviceType: r.serviceType,
        vehicleName: r.vehicleName,
        transmission: r.transmission,
        rideStatus: r.rideStatus,
        completedAt: r.completedAt,
        userName: `${r.userFirstName || ''} ${r.userLastName || ''}`.trim() || 'N/A'
      }))
    };
  }

  async getTransactions(query: QueryWalletTransactionDto): Promise<[any[], number]> {
    const { limit = 10, offset = 0, accountId, type, startDate, endDate } = query;
    
    try {
      const queryBuilder = this.transactionRepository.createQueryBuilder('transaction')
        .leftJoin('payment_history', 'payment', 'payment.transactionId = transaction.referenceId')
        .leftJoin('accounts', 'account', 'account.id = transaction.accountId')
        .leftJoin('drivers', 'driver', 'driver.accountId = account.id')
        .leftJoin('user_details', 'user', 'user.accountId = account.id')
        .select([
          'transaction.id',
          'transaction.walletId', 
          'transaction.accountId', 
          'transaction.amount', 
          'transaction.type',
          'transaction.balanceBefore', 
          'transaction.balanceAfter', 
          'transaction.description', 
          'transaction.referenceId', 
          'transaction.transactionDate'
        ])
        .addSelect('payment.paymentMethod', 'paymentMethod')
        .addSelect('payment.gatewayName', 'paymentGateway')
        .addSelect('account.userId', 'userId')
        .addSelect('account.email', 'email')
        .addSelect('account.phoneNumber', 'phoneNumber')
        .addSelect('account.roles', 'roles')
        .addSelect('driver.name', 'driverName')
        .addSelect('driver.selfieUrl', 'driverPhoto')
        .addSelect('user.firstName', 'userFirstName')
        .addSelect('user.lastName', 'userLastName')
        .addSelect('user.profilePicture', 'userPhoto');

      if (accountId) {
        queryBuilder.andWhere('transaction.accountId = :accountId', { accountId });
      }
      if (type) {
        queryBuilder.andWhere('transaction.type = :type', { type });
      }
      if (startDate) {
        queryBuilder.andWhere('transaction.transactionDate >= :startDate', { startDate });
      }
      if (endDate) {
        queryBuilder.andWhere('transaction.transactionDate <= :endDate', { endDate });
      }

      const count = await queryBuilder.getCount();
      const rawData = await queryBuilder
        .orderBy('transaction.transactionDate', 'DESC')
        .skip(offset)
        .take(limit)
        .getRawMany();
      
      const result = rawData.map(raw => ({
        id: raw.transaction_id,
        walletId: raw.transaction_walletId,
        accountId: raw.transaction_accountId,
        amount: raw.transaction_amount,
        type: raw.transaction_type,
        balanceBefore: raw.transaction_balanceBefore,
        balanceAfter: raw.transaction_balanceAfter,
        description: raw.transaction_description,
        referenceId: raw.transaction_referenceId,
        transactionDate: raw.transaction_transactionDate,
        account: {
          userId: raw.userId,
          email: raw.email,
          phoneNumber: raw.phoneNumber,
          roles: raw.roles,
          name: raw.roles === 'DRIVER' ? raw.driverName : `${raw.userFirstName || ''} ${raw.userLastName || ''}`.trim(),
          photo: raw.roles === 'DRIVER' ? raw.driverPhoto : raw.userPhoto
        }
      }));
      
      return [result, count];
      
    } catch (error) {
      throw error;
    }
  }

  private async sendRechargeNotifications(accountId: string, amount: number, newBalance: number, paymentMethod: string, transactionId: string): Promise<void> {
    try {
      const account = await this.accountRepository.findOne({ 
        where: { id: accountId }, 
        select: ['id', 'fcmToken', 'email', 'userId', 'roles']
      });

      if (!account) return;

      // Get user name based on role (separate queries to avoid join issues)
      let userName = account.userId;
      if (account.roles === 'DRIVER') {
        try {
          const driver = await this.driverRepository.findOne({ 
            where: { accountId: accountId },
            select: ['name'] 
          });
          userName = driver?.name || account.userId;
        } catch (error) {
          // Silent error handling
        }
      } else {
        try {
          const userDetailRepo = this.dataSource.getRepository('user_details');
          const userDetail = await userDetailRepo.findOne({ 
            where: { accountId: accountId },
            select: ['firstName', 'lastName'] 
          });
          if (userDetail) {
            userName = `${userDetail.firstName || ''} ${userDetail.lastName || ''}`.trim() || account.userId;
          }
        } catch (error) {
          // Silent error handling
        }
      }

      // Get settings for company logo
      let companyLogoUrl: string | undefined;
      try {
        const settings = await this.settingsService.getSystemSettings();
        companyLogoUrl = settings?.logoLight ?? undefined;
      } catch (error) {
        // Silent error handling
      }

      // FCM Notification (no DB storage)
      if (account.fcmToken) {
        try {
          await this.firebaseService.sendNotification(
            [account.fcmToken],
            '💰 Wallet Recharged Successfully',
            `Your wallet has been recharged with ${AmountUtil.formatForFCM(amount)}. New balance: ${AmountUtil.formatForFCM(newBalance)}. Transaction ID: ${transactionId}`,
            { 
              type: 'wallet_recharge', 
              amount: amount.toString(), 
              balance: newBalance.toString(),
              transactionId,
              paymentMethod 
            },
            companyLogoUrl
          );
        } catch (error) {
          // Silent error handling
        }
      }

      // Database Notification (important record)
      try {
        await this.notificationsService.create({
          title: 'Wallet Recharged',
          message: `Your wallet has been recharged with ${AmountUtil.formatForDB(amount)}. New balance: ${AmountUtil.formatForDB(newBalance)}`,
          type: NotificationType.IN_APP,
          category: NotificationCategory.WALLET_RECHARGE,
          priority: NotificationPriority.NORMAL,
          userIds: [accountId],
          createdBy: accountId
        });
      } catch (error) {
        // Fallback without createdBy
        try {
          await this.notificationsService.create({
            title: 'Wallet Recharged',
            message: `Your wallet has been recharged with ${AmountUtil.formatForDB(amount)}. New balance: ${AmountUtil.formatForDB(newBalance)}`,
            type: NotificationType.IN_APP,
            category: NotificationCategory.WALLET_RECHARGE,
            priority: NotificationPriority.NORMAL,
            userIds: [accountId]
          });
        } catch (fallbackError) {
          // Silent error handling
        }
      }
    } catch (error) {
      // Silent error handling
    }
  }

  private async sendDeductionNotifications(accountId: string, amount: number, newBalance: number, description: string, referenceId?: string): Promise<void> {
    try {
      const account = await this.accountRepository.findOne({ 
        where: { id: accountId }, 
        select: ['id', 'fcmToken', 'email', 'userId', 'roles']
      });

      if (!account) return;

      // Get user name based on role (separate queries to avoid join issues)
      let userName = account.userId;
      if (account.roles === 'DRIVER') {
        try {
          const driver = await this.driverRepository.findOne({ 
            where: { accountId: accountId },
            select: ['name'] 
          });
          userName = driver?.name || account.userId;
        } catch (error) {
          // Silent error handling
        }
      } else {
        try {
          const userDetailRepo = this.dataSource.getRepository('user_details');
          const userDetail = await userDetailRepo.findOne({ 
            where: { accountId: accountId },
            select: ['firstName', 'lastName'] 
          });
          if (userDetail) {
            userName = `${userDetail.firstName || ''} ${userDetail.lastName || ''}`.trim() || account.userId;
          }
        } catch (error) {
          // Silent error handling
        }
      }

      // Get settings for company logo
      let companyLogoUrl: string | undefined;
      try {
        const settings = await this.settingsService.getSystemSettings();
        companyLogoUrl = settings?.logoLight ?? undefined;
      } catch (error) {
        // Silent error handling
      }

      // FCM Notification (no DB storage)
      if (account.fcmToken) {
        try {
          await this.firebaseService.sendNotification(
            [account.fcmToken],
            '💸 Amount Deducted from Wallet',
            `${AmountUtil.formatForFCM(amount)} has been deducted from your wallet. New balance: ${AmountUtil.formatForFCM(newBalance)}. ${description}`,
            { 
              type: 'wallet_deduction', 
              amount: amount.toString(), 
              balance: newBalance.toString(),
              referenceId: referenceId || '',
              description 
            },
            companyLogoUrl
          );
        } catch (error) {
          // Silent error handling
        }
      }

      // Database Notification (important record)
      try {
        await this.notificationsService.create({
          title: 'Wallet Deduction',
          message: `${AmountUtil.formatForDB(amount)} has been deducted from your wallet. New balance: ${AmountUtil.formatForDB(newBalance)}`,
          type: NotificationType.IN_APP,
          category: NotificationCategory.WALLET,
          priority: NotificationPriority.HIGH,
          userIds: [accountId],
          createdBy: accountId
        });
      } catch (error) {
        // Fallback without createdBy
        try {
          await this.notificationsService.create({
            title: 'Wallet Deduction',
            message: `${AmountUtil.formatForDB(amount)} has been deducted from your wallet. New balance: ${AmountUtil.formatForDB(newBalance)}`,
            type: NotificationType.IN_APP,
            category: NotificationCategory.WALLET,
            priority: NotificationPriority.HIGH,
            userIds: [accountId]
          });
        } catch (fallbackError) {
          // Silent error handling
        }
      }
    } catch (error) {
      // Silent error handling
    }
  }

  private async sendRefundNotifications(accountId: string, amount: number, newBalance: number, description: string, referenceId?: string, refundReason?: string): Promise<void> {
    try {
      const account = await this.accountRepository.findOne({ 
        where: { id: accountId },
        select: ['id', 'fcmToken', 'email', 'userId', 'roles']
      });

      if (!account) {
        return;
      }

      // Get user name based on role (separate queries to avoid join issues)
      let userName = account.userId;
      if (account.roles === 'DRIVER') {
        try {
          const driver = await this.driverRepository.findOne({ 
            where: { accountId: accountId },
            select: ['name'] 
          });
          userName = driver?.name || account.userId;
        } catch (error) {
          // Silent error handling
        }
      } else {
        try {
          const userDetailRepo = this.dataSource.getRepository('user_details');
          const userDetail = await userDetailRepo.findOne({ 
            where: { accountId: accountId },
            select: ['firstName', 'lastName'] 
          });
          if (userDetail) {
            userName = `${userDetail.firstName || ''} ${userDetail.lastName || ''}`.trim() || account.userId;
          }
        } catch (error) {
          // Silent error handling
        }
      }

      // Get settings for company logo
      let companyLogoUrl: string | undefined;
      try {
        const settings = await this.settingsService.getSystemSettings();
        companyLogoUrl = settings?.logoLight ?? undefined;
      } catch (error) {
        // Silent error handling
      }

      // FCM Notification - Send if token exists and Firebase is enabled
      if (account.fcmToken && this.firebaseService.isFirebaseEnabled()) {
        try {
          await this.firebaseService.sendNotification(
            [account.fcmToken],
            '💰 Refund Processed',
            `${AmountUtil.formatForFCM(amount)} has been refunded to your wallet. New balance: ${AmountUtil.formatForFCM(newBalance)}. ${description}`,
            { 
              type: 'wallet_refund', 
              amount: amount.toString(), 
              balance: newBalance.toString(),
              referenceId: referenceId || '',
              description,
              refundReason: refundReason || ''
            },
            companyLogoUrl
          );
        } catch (error) {
          // Silent error handling
        }
      }

      // Database Notification - Use the EXACT same pattern as ride services
      try {
        await this.notificationsService.create({
          title: 'Refund Processed',
          message: `${AmountUtil.formatForDB(amount)} has been refunded to your wallet. New balance: ${AmountUtil.formatForDB(newBalance)}`,
          type: NotificationType.IN_APP,
          category: NotificationCategory.WALLET,
          priority: NotificationPriority.HIGH,
          userIds: [accountId],
          createdBy: accountId
        });
      } catch (error) {
        // Try creating notification without createdBy field as final fallback
        try {
          await this.notificationsService.create({
            title: 'Refund Processed',
            message: `${AmountUtil.formatForDB(amount)} has been refunded to your wallet. New balance: ${AmountUtil.formatForDB(newBalance)}`,
            type: NotificationType.IN_APP,
            category: NotificationCategory.WALLET,
            priority: NotificationPriority.HIGH,
            userIds: [accountId]
          });
        } catch (fallbackError) {
          // Silent error handling
        }
      }

      // Send refund email - Always send if email exists
      if (account.email) {
        try {
          await this.emailService.sendTemplateEmail(
            EmailTemplateType.REFUND_NOTIFICATION,
            account.email,
            {
              customerName: userName,
              refundAmount: AmountUtil.formatForEmail(amount),
              newBalance: AmountUtil.formatForEmail(newBalance),
              refundReason: refundReason || 'Not specified',
              referenceId: referenceId || '',
              refundDate: new Date().toLocaleDateString('en-IN', { 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })
            }
          );
        } catch (error) {
          // Silent error handling
        }
      }
      
    } catch (error) {
      // Silent error handling
    }
  }
}
