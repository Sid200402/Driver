/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNumber, IsDateString, IsEnum, IsOptional, Min, Max } from 'class-validator';
import { SurgeStatus } from '../entities/surge-pricing.entity';

export class CreateSurgePricingDto {
  @ApiProperty({ description: 'Location or zone name' })
  @IsString()
  location: string;

  @ApiProperty({ description: 'Price multiplier (1.2 to 5.0)', minimum: 1.2, maximum: 5.0 })
  @IsNumber()
  @Min(1.2)
  @Max(5.0)
  multiplier: number;

  @ApiProperty({ description: 'Surge start time' })
  @IsDateString()
  startTime: string;

  @ApiPropertyOptional({ description: 'Surge end time' })
  @IsOptional()
  @IsDateString()
  endTime: string;

  @ApiProperty({ description: 'Reason for surge pricing' })
  @IsString()
  reason: string;

  @ApiPropertyOptional({ description: 'Status', enum: SurgeStatus })
  @IsOptional()
  @IsEnum(SurgeStatus)
  status: SurgeStatus;

  @ApiProperty({ description: 'Base price before surge' })
  @IsNumber()
  @Min(0)
  basePrice: number;

  @ApiPropertyOptional({ description: 'Zone or area ID' })
  @IsOptional()
  @IsString()
  zoneId: string;
}

