/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNumber, IsOptional, Min, IsEnum, IsBoolean } from 'class-validator';
import { DefaultStatus } from '../../../shared/enums/status.enum';

export class CreateZoneDto {
  @ApiProperty({ description: 'Zone name' })
  @IsString()
  name: string;

  @ApiProperty({ description: 'Zone code (e.g., DT01, SB02)' })
  @IsString()
  code: string;

  @ApiProperty({ description: 'City ID' })
  @IsString()
  cityId: string;

  @ApiPropertyOptional({ description: 'Zone center latitude (required for circular zone)' })
  @IsOptional()
  @IsNumber()
  latitude?: number;

  @ApiPropertyOptional({ description: 'Zone center longitude (required for circular zone)' })
  @IsOptional()
  @IsNumber()
  longitude?: number;

  @ApiPropertyOptional({ description: 'Zone radius in kilometers (required for circular zone)' })
  @IsOptional()
  @IsNumber()
  @Min(0.1)
  radius?: number;

  @ApiPropertyOptional({ description: 'Zone boundaries as polygon coordinates (required for polygonal zone)' })
  @IsOptional()
  @IsString()
  boundaries?: string;

  @ApiProperty({ description: 'Base price for this zone' })
  @IsNumber()
  @Min(0)
  @IsOptional()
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

