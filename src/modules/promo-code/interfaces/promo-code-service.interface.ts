/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { PromoCode } from '../entities/promo-code.entity';
import { PromoRedemption } from '../entities/promo-redemption.entity';
import { CreatePromoCodeDto } from '../dto/create-promo-code.dto';
import { PromoCodeQueryDto } from '../dto/promo-code-query.dto';
import { RedeemPromoCodeDto, RedemptionQueryDto } from '../dto/redemption.dto';

export interface IPromoCodeService {
  createPromoCode(createDto: CreatePromoCodeDto): Promise<PromoCode>;
  findAllPromoCodes(query: PromoCodeQueryDto): Promise<{ result: PromoCode[]; count: number }>;
  findPromoCodeById(id: string): Promise<PromoCode>;
  updatePromoCode(id: string, updateDto: CreatePromoCodeDto, updatedBy: string): Promise<PromoCode>;
  deletePromoCode(id: string, deletedBy: string): Promise<void>;
  getPromoCodeStats(): Promise<any>;
  redeemPromoCode(accountId: string, redeemDto: RedeemPromoCodeDto): Promise<PromoRedemption>;
  findAllRedemptions(query: RedemptionQueryDto): Promise<{ result: any[]; count: number }>;
  findAvailablePromoCodes(accountId: string, query: PromoCodeQueryDto): Promise<{ result: PromoCode[]; count: number }>;
  findRedemptionsByUser(accountId: string, query: RedemptionQueryDto): Promise<{ result: any[]; count: number }>;
}
