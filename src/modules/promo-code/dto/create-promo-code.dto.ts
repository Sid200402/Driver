/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, IsUUID, Min, IsBoolean, IsArray } from 'class-validator';
import { DiscountType, UserSegmentType } from '../../../shared/enums/promo-code.enum';

export class CreatePromoCodeDto {
  @ApiProperty({ example: 'WELCOME50' })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiProperty({ example: 'Welcome discount for new users' })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({ example: '2024-01-01T00:00:00.000Z', required: false })
  @IsOptional()
  @Transform(({ value }) => value ? new Date(value) : undefined)
  startDate?: Date;

  @ApiProperty({ example: '2024-12-31T23:59:59.000Z' })
  @IsNotEmpty()
  @Transform(({ value }) => new Date(value))
  expiryDate: Date;

  @ApiProperty({ enum: DiscountType, example: DiscountType.PERCENTAGE })
  @IsEnum(DiscountType)
  discountType: DiscountType;

  @ApiProperty({ example: 50 })
  @IsNumber()
  @Min(0)
  @Transform(({ value }) => parseFloat(value))
  discountValue: number;

  @ApiProperty({ example: 1000 })
  @IsNumber()
  @Min(1)
  maxUsage: number;

  @ApiProperty({ example: 1, required: false })
  @IsOptional()
  @IsNumber()
  @Min(1)
  perUserLimit?: number;

  @ApiProperty({ example: 100, required: false })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Transform(({ value }) => value ? parseFloat(value) : undefined)
  minOrderAmount?: number;

  @ApiProperty({ example: 500, required: false })
  @IsOptional()
  @IsNumber()
  @Min(0)
  @Transform(({ value }) => value ? parseFloat(value) : undefined)
  maxDiscountAmount?: number;

  @ApiProperty({ example: false, required: false })
  @IsOptional()
  @IsBoolean()
  autoApply?: boolean;

  @ApiProperty({ example: false, required: false })
  @IsOptional()
  @IsBoolean()
  isStackable?: boolean;

  @ApiProperty({ example: [], required: false })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  serviceTypeIds?: string[];

  @ApiProperty({ enum: UserSegmentType, required: false })
  @IsOptional()
  @IsEnum(UserSegmentType)
  targetUserSegment?: UserSegmentType;

  @IsOptional()
  @IsUUID()
  createdBy?: string;
}