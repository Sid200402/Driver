/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { IsOptional, IsBoolean, IsDateString, IsEnum } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class GenerateRevenueReportDto {
  @ApiPropertyOptional({ description: 'Start date for the report' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for the report' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Include commission data' })
  @IsOptional()
  @IsBoolean()
  includeCommissions?: boolean;

  @ApiPropertyOptional({ description: 'Include tax data' })
  @IsOptional()
  @IsBoolean()
  includeTaxes?: boolean;

  @ApiPropertyOptional({ 
    description: 'Group data by time period',
    enum: ['day', 'week', 'month'],
    default: 'day'
  })
  @IsOptional()
  @IsEnum(['day', 'week', 'month'])
  groupBy?: 'day' | 'week' | 'month' = 'day';

  @ApiPropertyOptional({ 
    description: 'Export format',
    enum: ['excel', 'pdf'],
    default: 'excel'
  })
  @IsOptional()
  @IsEnum(['excel', 'pdf'])
  format?: 'excel' | 'pdf' = 'excel';
}