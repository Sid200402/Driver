/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsNumber } from 'class-validator';
import { QueryBaseDto } from '../../../shared/dto/query-base.dto';
import { SurgeStatus } from '../entities/surge-pricing.entity';

export class QuerySurgePricingDto extends QueryBaseDto {
  @ApiPropertyOptional({ description: 'Filter by location' })
  @IsOptional()
  @IsString()
  location: string;

  @ApiPropertyOptional({ description: 'Filter by status', enum: SurgeStatus })
  @IsOptional()
  @IsEnum(SurgeStatus)
  status: SurgeStatus;

  @ApiPropertyOptional({ description: 'Filter by zone ID' })
  @IsOptional()
  @IsString()
  zoneId: string;

  @ApiPropertyOptional({ description: 'Minimum multiplier' })
  @IsOptional()
  @IsNumber()
  minMultiplier: number;

  @ApiPropertyOptional({ description: 'Maximum multiplier' })
  @IsOptional()
  @IsNumber()
  maxMultiplier: number;
}

