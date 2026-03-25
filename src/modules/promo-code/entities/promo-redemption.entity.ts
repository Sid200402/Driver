/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Column, Entity, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../shared/entity/base.entity';
import { RedemptionStatus } from '../../../shared/enums/promo-code.enum';
import { Account } from '../../account/entities/account.entity';
import { PromoCode } from './promo-code.entity';

@Entity('promo_redemptions')
export class PromoRedemption extends BaseEntity {
  @Column({ type: 'uuid' })
  promoCodeId: string;

  @Column({ type: 'uuid' })
  accountId: string;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  discountAmount: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  originalPrice: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  finalPrice: number;

  @Column({ type: 'enum', enum: RedemptionStatus, default: RedemptionStatus.APPLIED })
  status: RedemptionStatus;

  @Column({ type: 'uuid', nullable: true })
  orderId: string;

  @ManyToOne(() => PromoCode, promoCode => promoCode.redemptions)
  promoCode: PromoCode;

  @ManyToOne(() => Account, account => account.promoRedemptions)
  account: Account;
}