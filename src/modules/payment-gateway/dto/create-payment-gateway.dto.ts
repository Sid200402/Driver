/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEnum, IsOptional, IsString } from 'class-validator';
import { Currency } from '../../../shared/enums/currency.enum';
import { PaymentGateway } from '../../../shared/enums/payment-gateway.enum';
import { DefaultStatus } from '../../../shared/enums/status.enum';

export class CreatePaymentGatewayDto {
  @ApiProperty({ enum: PaymentGateway })
  @IsEnum(PaymentGateway)
  provider: PaymentGateway;

  @ApiPropertyOptional({ enum: Currency, default: Currency.USD })
  @IsOptional()
  @IsEnum(Currency)
  currency: Currency = Currency.USD;

  @ApiPropertyOptional({ enum: DefaultStatus, default: DefaultStatus.DEACTIVE })
  @IsOptional()
  @IsEnum(DefaultStatus)
  status: DefaultStatus = DefaultStatus.DEACTIVE;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  testPublicKey: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  testSecretKey: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  testWebhookSecret: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  testClientId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  testClientSecret: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  livePublicKey: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  liveSecretKey: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  liveWebhookSecret: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  liveClientId: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  liveClientSecret: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  apiEndpoint: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  merchantId: string;
}

