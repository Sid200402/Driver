/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, MoreThan, In } from 'typeorm';
import { PromoCode } from './entities/promo-code.entity';
import { PromoRedemption } from './entities/promo-redemption.entity';
import { Account } from '../account/entities/account.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { CreatePromoCodeDto } from './dto/create-promo-code.dto';
import { AssignPromoCodeDto } from './dto/assign-promo-code.dto';
import { PromoCodeQueryDto } from './dto/promo-code-query.dto';
import { RedeemPromoCodeDto, RedemptionQueryDto } from './dto/redemption.dto';
import { PromoCodeStatus, RedemptionStatus, DiscountType } from '../../shared/enums/promo-code.enum';
import { NotificationType, NotificationCategory, NotificationPriority } from '../../shared/enums/notification.enum';
import { IPromoCodeService } from './interfaces/promo-code-service.interface';

@Injectable()
export class PromoCodeService implements IPromoCodeService {
  constructor(
    @InjectRepository(PromoCode)
    private readonly promoCodeRepository: Repository<PromoCode>,
    @InjectRepository(PromoRedemption)
    private readonly redemptionRepository: Repository<PromoRedemption>,
    @InjectRepository(Account)
    private readonly accountRepository: Repository<Account>,
    private readonly notificationsService: NotificationsService,
  ) {}

  async createPromoCode(createDto: CreatePromoCodeDto): Promise<PromoCode> {
    const existingCode = await this.promoCodeRepository.findOne({
      where: { code: createDto.code }
    });

    if (existingCode) {
      throw new BadRequestException('Promo code already exists');
    }

    const promoCode = this.promoCodeRepository.create(createDto);
    return this.promoCodeRepository.save(promoCode);
  }

  async findAllPromoCodes(query: PromoCodeQueryDto): Promise<{ result: PromoCode[]; count: number }> {
    const queryBuilder = this.promoCodeRepository.createQueryBuilder('promo');

    if (query.search) {
      queryBuilder.andWhere('promo.code ILIKE :search OR promo.description ILIKE :search', {
        search: `%${query.search}%`
      });
    }

    if (query.status) {
      queryBuilder.andWhere('promo.status = :status', { status: query.status });
    }

    if (query.expiringSoon) {
      const nextMonth = new Date();
      nextMonth.setMonth(nextMonth.getMonth() + 1);
      queryBuilder.andWhere('promo.expiryDate <= :nextMonth', { nextMonth });
    }

    queryBuilder
      .orderBy('promo.createdAt', 'DESC')
      .skip(query.offset || 0)
      .take(query.limit || 10);

    const [result, count] = await queryBuilder.getManyAndCount();
    return { result, count };
  }

  async findPromoCodeById(id: string): Promise<PromoCode> {
    const promoCode = await this.promoCodeRepository.findOne({ where: { id } });
    if (!promoCode) {
      throw new NotFoundException('Promo code not found');
    }
    return promoCode;
  }

  async updatePromoCode(id: string, updateDto: CreatePromoCodeDto, updatedBy: string): Promise<PromoCode> {
    const promoCode = await this.findPromoCodeById(id);
    Object.assign(promoCode, updateDto, { updatedBy });
    return this.promoCodeRepository.save(promoCode);
  }

  async deletePromoCode(id: string, deletedBy: string): Promise<void> {
    const promoCode = await this.findPromoCodeById(id);
    promoCode.updatedBy = deletedBy;
    await this.promoCodeRepository.softRemove(promoCode);
  }

  async hardDeletePromoCode(id: string, deletedBy: string): Promise<void> {
    const promoCode = await this.findPromoCodeById(id);
    await this.promoCodeRepository.remove(promoCode);
  }

  async assignPromoCode(id: string, assignDto: AssignPromoCodeDto, assignedBy: string): Promise<number> {
    const promoCode = await this.findPromoCodeById(id);
    let assignedCount = 0;
    let userIds: string[] = [];

    // Assign to user segment
    if (assignDto.userSegment) {
      promoCode.targetUserSegment = assignDto.userSegment;
      await this.promoCodeRepository.save(promoCode);
      
      const users = await this.accountRepository.find({
        where: { userSegment: assignDto.userSegment },
        select: ['id']
      });
      
      userIds = users.map(u => u.id);
      assignedCount = users.length;
    }

    // Assign to specific users
    if (assignDto.userIds && assignDto.userIds.length > 0) {
      const users = await this.accountRepository.find({
        where: { id: In(assignDto.userIds) }
      });

      if (users.length !== assignDto.userIds.length) {
        throw new BadRequestException('Some user IDs are invalid');
      }

      userIds = assignDto.userIds;
      assignedCount = users.length;
    }

    // Send notifications to assigned users
    if (userIds.length > 0) {
      const discountText = promoCode.discountType === DiscountType.PERCENTAGE 
        ? `${promoCode.discountValue}%` 
        : `₹${promoCode.discountValue}`;

      this.notificationsService.create({
        title: '🎉 New Promo Code Available!',
        message: `You've received a ${discountText} discount code: ${promoCode.code}. Use it on your next ride!`,
        type: NotificationType.IN_APP,
        category: NotificationCategory.PROMOTIONAL,
        priority: NotificationPriority.HIGH,
        userIds: userIds,
        createdBy: assignedBy
      }).catch(() => {});

      // Send email notification
      this.notificationsService.create({
        title: 'New Promo Code - ' + promoCode.code,
        message: `Great news! You've received a special ${discountText} discount. Use code ${promoCode.code} on your next ride. Valid until ${new Date(promoCode.expiryDate).toLocaleDateString()}.`,
        type: NotificationType.EMAIL,
        category: NotificationCategory.PROMOTIONAL,
        priority: NotificationPriority.HIGH,
        userIds: userIds,
        createdBy: assignedBy
      }).catch(() => {});
    }

    return assignedCount;
  }

  async getPromoCodeStats(): Promise<any> {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    const nextMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

    const [activePromos, expiringThisMonth, totalRedemptions, totalDiscountGiven, activeUsers, currentMonthRedemptions, lastMonthRedemptions] = await Promise.all([
      this.promoCodeRepository.count({ where: { status: PromoCodeStatus.ACTIVE } }),
      this.promoCodeRepository.count({
        where: {
          status: PromoCodeStatus.ACTIVE,
          expiryDate: Between(now, nextMonth)
        }
      }),
      this.redemptionRepository.count(),
      this.redemptionRepository
        .createQueryBuilder('redemption')
        .select('SUM(redemption.discountAmount)', 'total')
        .getRawOne(),
      this.redemptionRepository
        .createQueryBuilder('redemption')
        .select('COUNT(DISTINCT redemption.accountId)', 'count')
        .getRawOne(),
      this.redemptionRepository.count({
        where: {
          createdAt: Between(startOfMonth, endOfMonth)
        }
      }),
      this.redemptionRepository.count({
        where: {
          createdAt: Between(startOfLastMonth, endOfLastMonth)
        }
      })
    ]);

    let redemptionGrowth = 0;
    if (lastMonthRedemptions > 0) {
      redemptionGrowth = Math.round(((currentMonthRedemptions - lastMonthRedemptions) / lastMonthRedemptions) * 100);
    } else if (currentMonthRedemptions > 0) {
      redemptionGrowth = 100; // 100% growth if no previous data
    }

    return {
      activePromos,
      expiringThisMonth,
      totalRedemptions,
      totalDiscountGiven: parseFloat(totalDiscountGiven?.total || '0'),
      activeUsers: parseInt(activeUsers?.count || '0'),
      redemptionGrowth
    };
  }

  async redeemPromoCode(accountId: string, redeemDto: RedeemPromoCodeDto): Promise<PromoRedemption> {
    const promoCode = await this.promoCodeRepository.findOne({
      where: { code: redeemDto.code, status: PromoCodeStatus.ACTIVE }
    });

    if (!promoCode) {
      throw new NotFoundException('Promo code not found or inactive');
    }

    if (promoCode.expiryDate < new Date()) {
      throw new BadRequestException('Promo code has expired');
    }

    if (promoCode.currentUsage >= promoCode.maxUsage) {
      throw new BadRequestException('Promo code usage limit reached');
    }

    if (promoCode.minOrderAmount && redeemDto.originalPrice < promoCode.minOrderAmount) {
      throw new BadRequestException(`Minimum order amount is ${promoCode.minOrderAmount}`);
    }

    let discountAmount = 0;
    if (promoCode.discountType === DiscountType.PERCENTAGE) {
      discountAmount = (redeemDto.originalPrice * promoCode.discountValue) / 100;
    } else {
      discountAmount = promoCode.discountValue;
    }

    if (promoCode.maxDiscountAmount && discountAmount > promoCode.maxDiscountAmount) {
      discountAmount = promoCode.maxDiscountAmount;
    }

    const finalPrice = redeemDto.originalPrice - discountAmount;

    const redemption = this.redemptionRepository.create({
      promoCodeId: promoCode.id,
      accountId,
      discountAmount,
      originalPrice: redeemDto.originalPrice,
      finalPrice,
      orderId: redeemDto.orderId,
      status: RedemptionStatus.APPLIED
    });

    await this.redemptionRepository.save(redemption);

    // Update promo code usage
    promoCode.currentUsage += 1;
    await this.promoCodeRepository.save(promoCode);

    return redemption;
  }

  async findAllRedemptions(query: RedemptionQueryDto): Promise<{ result: any[]; count: number }> {
    const queryBuilder = this.redemptionRepository
      .createQueryBuilder('redemption')
      .leftJoinAndSelect('redemption.promoCode', 'promoCode')
      .leftJoinAndSelect('redemption.account', 'account')
      .leftJoin('user_details', 'userDetail', 'userDetail.accountId = account.id')
      .leftJoin('drivers', 'driver', 'driver.accountId = account.id')
      .addSelect(['userDetail.firstName', 'userDetail.lastName', 'driver.name']);

    if (query.keyword) {
      queryBuilder.andWhere(
        'promoCode.code ILIKE :search OR COALESCE(userDetail.firstName, \'\') ILIKE :search OR COALESCE(userDetail.lastName, \'\') ILIKE :search OR COALESCE(driver.name, \'\') ILIKE :search',
        { search: `%${query.keyword}%` }
      );
    }

    if (query.status) {
      queryBuilder.andWhere('redemption.status = :status', { status: query.status });
    }

    queryBuilder
      .orderBy('redemption.createdAt', 'DESC')
      .skip(query.offset || 0)
      .take(query.limit || 10);

    const [result, count] = await queryBuilder.getManyAndCount();
    return { result, count };
  }

  async findAvailablePromoCodes(accountId: string, query: PromoCodeQueryDto): Promise<{ result: PromoCode[]; count: number }> {
    const account = await this.accountRepository.findOne({ where: { id: accountId } });
    if (!account) {
      throw new NotFoundException('Account not found');
    }

    const queryBuilder = this.promoCodeRepository
      .createQueryBuilder('promo')
      .where('promo.status = :status', { status: PromoCodeStatus.ACTIVE })
      .andWhere('promo.expiryDate > :now', { now: new Date() })
      .andWhere('promo.currentUsage < promo.maxUsage');

    // Filter by user segment if applicable
    if (account.userSegment) {
      queryBuilder.andWhere(
        '(promo.targetUserSegment IS NULL OR promo.targetUserSegment = :segment)',
        { segment: account.userSegment }
      );
    }

    if (query.search) {
      queryBuilder.andWhere('promo.code ILIKE :search OR promo.description ILIKE :search', {
        search: `%${query.search}%`
      });
    }

    queryBuilder
      .orderBy('promo.discountValue', 'DESC')
      .skip(query.offset || 0)
      .take(query.limit || 10);

    const [result, count] = await queryBuilder.getManyAndCount();
    return { result, count };
  }

  async findRedemptionsByUser(accountId: string, query: RedemptionQueryDto): Promise<{ result: any[]; count: number }> {
    const queryBuilder = this.redemptionRepository
      .createQueryBuilder('redemption')
      .leftJoinAndSelect('redemption.promoCode', 'promoCode')
      .where('redemption.accountId = :accountId', { accountId });

    if (query.status) {
      queryBuilder.andWhere('redemption.status = :status', { status: query.status });
    }

    queryBuilder
      .orderBy('redemption.createdAt', 'DESC')
      .skip(query.offset || 0)
      .take(query.limit || 10);

    const [result, count] = await queryBuilder.getManyAndCount();
    return { result, count };
  }
}