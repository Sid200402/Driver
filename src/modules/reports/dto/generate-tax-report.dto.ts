/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { IsOptional, IsArray, IsString, IsDateString, IsEnum } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class GenerateTaxReportDto {
  @ApiPropertyOptional({ description: 'Start date for the report' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for the report' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ 
    description: 'Tax types to include',
    isArray: true
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  taxType?: string[];

  @ApiPropertyOptional({ description: 'Filter by specific ride ID' })
  @IsOptional()
  @IsString()
  rideId?: string;

  @ApiPropertyOptional({ description: 'Filter by specific driver ID' })
  @IsOptional()
  @IsString()
  driverId?: string;

  @ApiPropertyOptional({ description: 'Filter by location' })
  @IsOptional()
  @IsString()
  location?: string;

  @ApiPropertyOptional({ 
    description: 'Export format',
    enum: ['excel', 'pdf'],
    default: 'excel'
  })
  @IsOptional()
  @IsEnum(['excel', 'pdf'])
  format?: 'excel' | 'pdf' = 'excel';
}