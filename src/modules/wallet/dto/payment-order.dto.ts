/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNumber, IsEnum, IsOptional, IsString, Min } from 'class-validator';
import { PaymentGateway } from '../../../shared/enums/payment-gateway.enum';

export class CreatePaymentOrderDto {
  @ApiProperty({ description: 'Amount to recharge', example: 500 })
  @IsNumber()
  @Min(1)
  amount: number;

  @ApiProperty({ enum: PaymentGateway, description: 'Payment gateway to use' })
  @IsEnum(PaymentGateway)
  paymentGateway: PaymentGateway;

  @ApiPropertyOptional({ description: 'Description for the transaction' })
  @IsOptional()
  @IsString()
  description?: string;
}

export class VerifyPaymentDto {
  @ApiProperty({ description: 'Payment gateway order ID' })
  @IsString()
  orderId: string;

  @ApiProperty({ description: 'Payment gateway payment ID' })
  @IsString()
  paymentId: string;

  @ApiProperty({ description: 'Payment gateway signature' })
  @IsString()
  signature: string;

  @ApiProperty({ enum: PaymentGateway })
  @IsEnum(PaymentGateway)
  paymentGateway: PaymentGateway;
}
