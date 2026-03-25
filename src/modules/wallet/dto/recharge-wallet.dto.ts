/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { IsString, IsNumber, IsOptional, Min, IsEnum } from 'class-validator';
import { PaymentMethod } from '../../../shared/enums/payment-method.enum';
import { PaymentGateway } from '../../../shared/enums/payment-gateway.enum';

export class RechargeWalletDto {
  @IsString()
  accountId: string;

  @IsNumber()
  @Min(1)
  amount: number;

  @IsEnum(PaymentMethod)
  paymentMethod: PaymentMethod;

  @IsEnum(PaymentGateway)
  @IsOptional()
  paymentGateway?: PaymentGateway;

  @IsString()
  @IsOptional()
  description?: string;

  @IsString()
  @IsOptional()
  gatewayTransactionId?: string;

  @IsString()
  @IsOptional()
  referenceId?: string;
}
