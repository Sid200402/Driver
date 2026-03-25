/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNumber, Min } from 'class-validator';
import { Currency } from '../../../shared/enums/currency.enum';

export class CurrencyMigrationDto {
  @ApiProperty({ enum: Currency, description: 'Target currency to migrate to' })
  @IsEnum(Currency)
  targetCurrency: Currency;

  @ApiProperty({ description: 'Exchange rate from current currency to target currency' })
  @IsNumber()
  @Min(0.001)
  exchangeRate: number;
}