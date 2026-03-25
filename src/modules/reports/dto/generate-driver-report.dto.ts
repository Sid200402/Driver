/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { IsOptional, IsBoolean, IsDateString, IsEnum } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class GenerateDriverReportDto {
  @ApiPropertyOptional({ description: 'Start date for the report' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for the report' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Include only active drivers' })
  @IsOptional()
  @IsBoolean()
  activeDriversOnly?: boolean;

  @ApiPropertyOptional({ description: 'Include performance metrics' })
  @IsOptional()
  @IsBoolean()
  performanceMetrics?: boolean;

  @ApiPropertyOptional({ 
    description: 'Export format',
    enum: ['excel', 'pdf'],
    default: 'excel'
  })
  @IsOptional()
  @IsEnum(['excel', 'pdf'])
  format?: 'excel' | 'pdf' = 'excel';
}