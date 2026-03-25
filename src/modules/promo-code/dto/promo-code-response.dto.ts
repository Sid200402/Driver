/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { DiscountType, PromoCodeStatus } from '../../../shared/enums/promo-code.enum';

export class PromoCodeResponseDto {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  code: string;

  @ApiProperty()
  @Expose()
  description: string;

  @ApiProperty({ enum: DiscountType })
  @Expose()
  discountType: DiscountType;

  @ApiProperty()
  @Expose()
  discountValue: number;

  @ApiProperty()
  @Expose()
  maxUsage: number;

  @ApiProperty()
  @Expose()
  currentUsage: number;

  @ApiProperty()
  @Expose()
  minOrderAmount: number;

  @ApiProperty()
  @Expose()
  maxDiscountAmount: number;

  @ApiProperty()
  @Expose()
  expiryDate: Date;

  @ApiProperty({ enum: PromoCodeStatus })
  @Expose()
  status: PromoCodeStatus;

  @ApiProperty()
  @Expose()
  targetSegmentId: string;

  @ApiProperty()
  @Expose()
  createdAt: Date;

  @ApiProperty()
  @Expose()
  updatedAt: Date;
}

export class PromoCodeListResponseDto {
  @ApiProperty({ type: [PromoCodeResponseDto] })
  @Type(() => PromoCodeResponseDto)
  @Expose()
  result: PromoCodeResponseDto[];

  @ApiProperty()
  @Expose()
  count: number;
}

export class PromoCodeStatsDto {
  @ApiProperty()
  @Expose()
  activePromos: number;

  @ApiProperty()
  @Expose()
  expiringThisMonth: number;

  @ApiProperty()
  @Expose()
  totalRedemptions: number;

  @ApiProperty()
  @Expose()
  redemptionGrowth: number;

  @ApiProperty()
  @Expose()
  totalDiscountGiven: number;

  @ApiProperty()
  @Expose()
  activeUsers: number;
}