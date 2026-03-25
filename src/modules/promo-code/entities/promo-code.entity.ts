/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Column, Entity, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../shared/entity/base.entity';
import { DiscountType, PromoCodeStatus, UserSegmentType } from '../../../shared/enums/promo-code.enum';
import { PromoRedemption } from './promo-redemption.entity';
import { Ride } from '../../rides/entities/ride.entity';

@Entity('promo_codes')
export class PromoCode extends BaseEntity {
  @Column({ type: 'varchar', length: 50, unique: true })
  code: string;

  @Column({ type: 'varchar', length: 255 })
  description: string;

  @Column({ type: 'timestamp', nullable: true, default: () => 'CURRENT_TIMESTAMP' })
  startDate: Date;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  expiryDate: Date;

  @Column({ type: 'enum', enum: DiscountType })
  discountType: DiscountType;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  discountValue: number;

  @Column({ type: 'int', default: 0 })
  maxUsage: number;

  @Column({ type: 'int', default: 0 })
  currentUsage: number;

  @Column({ type: 'int', default: 1 })
  perUserLimit: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  minOrderAmount: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  maxDiscountAmount: number;

  @Column({ type: 'boolean', default: false })
  autoApply: boolean;

  @Column({ type: 'boolean', default: false })
  isStackable: boolean;

  @Column({ type: 'jsonb', nullable: true })
  serviceTypeIds: string[];

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  totalDiscountGiven: number;

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  totalRevenueGenerated: number;

  @Column({ type: 'enum', enum: PromoCodeStatus, default: PromoCodeStatus.ACTIVE })
  status: PromoCodeStatus;

  @Column({ type: 'enum', enum: UserSegmentType, nullable: true })
  targetUserSegment: UserSegmentType;


  @OneToMany(() => PromoRedemption, redemption => redemption.promoCode)
  redemptions: PromoRedemption[];

  @OneToMany(() => Ride, ride => ride.promoCode)
  rides: Ride[];
}