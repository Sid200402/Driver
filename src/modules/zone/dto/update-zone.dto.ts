/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNumber, IsOptional, Min, IsEnum, IsBoolean } from 'class-validator';
import { DefaultStatus } from '../../../shared/enums/status.enum';

export class UpdateZoneDto {
  @ApiPropertyOptional({ description: 'Zone name' })
  @IsOptional()
  @IsString()
  name: string;

  @ApiPropertyOptional({ description: 'Zone code (e.g., DT01, SB02)' })
  @IsOptional()
  @IsString()
  code: string;

  @ApiPropertyOptional({ description: 'City ID' })
  @IsOptional()
  @IsString()
  cityId: string;

  @ApiPropertyOptional({ description: 'Zone center latitude' })
  @IsOptional()
  @IsNumber()
  latitude: number;

  @ApiPropertyOptional({ description: 'Zone center longitude' })
  @IsOptional()
  @IsNumber()
  longitude: number;

  @ApiPropertyOptional({ description: 'Zone radius in kilometers' })
  @IsOptional()
  @IsNumber()
  @Min(0.1)
  radius: number;

  @ApiPropertyOptional({ description: 'Zone boundaries as text coordinates (optional)' })
  @IsOptional()
  @IsString()
  boundaries: string;

  @ApiPropertyOptional({ description: 'Base price for this zone' })
  @IsOptional()
  @IsNumber()
  @Min(0)
  basePrice: number;

  @ApiPropertyOptional({ description: 'Is intercity service allowed' })
  @IsOptional()
  @IsBoolean()
  intercityAllowed: boolean;

  @ApiPropertyOptional({ description: 'Is surge pricing enabled' })
  @IsOptional()
  @IsBoolean()
  surgeEnabled: boolean;

  @ApiPropertyOptional({ description: 'Zone status', enum: DefaultStatus })
  @IsOptional()
  @IsEnum(DefaultStatus)
  status: DefaultStatus;

  @ApiPropertyOptional({ description: 'Zone priority' })
  @IsOptional()
  @IsNumber()
  priority: number;
}

