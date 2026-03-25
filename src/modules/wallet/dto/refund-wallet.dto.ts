/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { IsString, IsNumber, IsOptional, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RefundWalletDto {
  @ApiProperty({ description: 'Account ID to refund' })
  @IsString()
  accountId: string;

  @ApiProperty({ description: 'Refund amount', minimum: 0.01 })
  @IsNumber()
  @Min(0.01)
  amount: number;

  @ApiProperty({ description: 'Refund description' })
  @IsString()
  description: string;

  @ApiProperty({ description: 'Reference ID (ride ID, transaction ID, etc.)', required: false })
  @IsOptional()
  @IsString()
  referenceId?: string;

  @ApiProperty({ description: 'Original transaction ID being refunded', required: false })
  @IsOptional()
  @IsString()
  originalTransactionId?: string;

  @ApiProperty({ description: 'Refund reason', required: false })
  @IsOptional()
  @IsString()
  refundReason?: string;
}