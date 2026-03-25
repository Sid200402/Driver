/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';
import { QueryBaseDto } from '../../../shared/dto/query-base.dto';
import { Currency } from '../../../shared/enums/currency.enum';
import { PaymentGateway } from '../../../shared/enums/payment-gateway.enum';
import { PaymentMethod } from '../../../shared/enums/payment-method.enum';
import { PaymentStatus } from '../../../shared/enums/payment-status.enum';
import { PaymentType } from '../../../shared/enums/payment-type.enum';

export class QueryPaymentHistoryDto extends QueryBaseDto {
  @ApiPropertyOptional({
    description: 'Filter by payment type',
  })
  @IsOptional()
  @IsString()
  paymentType: string;

  @ApiPropertyOptional({
    description: 'Filter by payment method',
  })
  @IsOptional()
  @IsString()
  paymentMethod: string;

  @ApiPropertyOptional({
    description: 'Filter by payment status',
  })
  @IsOptional()
  @IsString()
  paymentStatus: string;

  @ApiPropertyOptional({ description: 'Filter by currency' })
  @IsOptional()
  @IsString()
  currency: string;

  @ApiPropertyOptional({
    description: 'Filter by gateway',
  })
  @IsOptional()
  @IsString()
  gatewayName: string;

  @ApiPropertyOptional({ description: 'Filter by from account ID' })
  @IsOptional()
  @IsUUID()
  fromAccountId: string;

  @ApiPropertyOptional({ description: 'Filter by to account ID' })
  @IsOptional()
  @IsUUID()
  toAccountId: string;
}


