/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString, IsNumber, IsEnum, Min } from 'class-validator';
import { PaymentGateway } from '../../../shared/enums/payment-gateway.enum';

export class UpdatePaymentSettingsDto {
  @ApiPropertyOptional({ enum: PaymentGateway })
  @IsOptional()
  @IsEnum(PaymentGateway)
  gatewayName?: PaymentGateway;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  minAmount?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  maxAmount?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  globalPaymentLimit?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  enableAutoRefunds?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  sendEmailNotifications?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  enableWebhookEvents?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  webhookUrl?: string;
}

