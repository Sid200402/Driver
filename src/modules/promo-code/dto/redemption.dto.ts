/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, IsUUID, Min } from 'class-validator';
import { RedemptionStatus } from '../../../shared/enums/promo-code.enum';
import { PaginationDto } from '../../../shared/dto/pagination.dto';

export class RedeemPromoCodeDto {
  @ApiProperty({ example: 'WELCOME50' })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiProperty({ example: 100 })
  @IsNumber()
  @Min(0)
  originalPrice: number;

  @ApiProperty({ required: false })
  @IsUUID()
  orderId?: string;
}

export class RedemptionResponseDto {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  code: string;

  @ApiProperty()
  @Expose()
  userName: string;

  @ApiProperty()
  @Expose()
  discountAmount: number;

  @ApiProperty()
  @Expose()
  originalPrice: number;

  @ApiProperty()
  @Expose()
  finalPrice: number;

  @ApiProperty({ enum: RedemptionStatus })
  @Expose()
  status: RedemptionStatus;

  @ApiProperty()
  @Expose()
  createdAt: Date;
}

export class RedemptionListResponseDto {
  @ApiProperty({ type: [RedemptionResponseDto] })
  @Type(() => RedemptionResponseDto)
  @Expose()
  result: RedemptionResponseDto[];

  @ApiProperty()
  @Expose()
  count: number;
}

export class RedemptionQueryDto extends PaginationDto {
  @ApiProperty({ required: false, enum: RedemptionStatus })
  @IsOptional()
  @IsEnum(RedemptionStatus)
  status?: RedemptionStatus;

}