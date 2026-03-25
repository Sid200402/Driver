/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { Currency } from '../../../shared/enums/currency.enum';
import { DistanceUnit, TemperatureUnit } from '../../../shared/enums/global-parameters.enum';
import { Timezone } from '../../../shared/enums/timezone.enum';

export class UpdateCurrencyDto {
  @ApiProperty({ enum: Currency })
  @IsEnum(Currency)
  currency: Currency;
}

export class UpdateDistanceUnitDto {
  @ApiProperty({ enum: DistanceUnit })
  @IsEnum(DistanceUnit)
  unit: DistanceUnit;
}

export class UpdateTemperatureUnitDto {
  @ApiProperty({ enum: TemperatureUnit })
  @IsEnum(TemperatureUnit)
  unit: TemperatureUnit;
}

export class UpdateTimezoneDto {
  @ApiProperty({ enum: Timezone })
  @IsEnum(Timezone)
  timezone: Timezone;
}