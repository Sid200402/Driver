/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNumber, IsOptional, IsBoolean, IsString, Min } from 'class-validator';
import { PaymentGateway } from '../../../shared/enums/payment-gateway.enum';

export class CreatePaymentSettingsDto {
  @ApiProperty({ enum: PaymentGateway })
  @IsEnum(PaymentGateway)
  gatewayName: PaymentGateway;

  @ApiProperty()
  @IsNumber()
  @Min(0)
  minAmount: number;

  @ApiProperty()
  @IsNumber()
  @Min(0)
  maxAmount: number;

  @ApiProperty()
  @IsNumber()
  @Min(0)
  globalPaymentLimit: number;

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
