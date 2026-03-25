/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { IsEnum, IsOptional, IsDateString, ValidateIf } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class BaseReportDto {
  @ApiProperty({
    enum: ['today', 'date', 'dateRange'],
    description: 'Date filter type',
    example: 'today'
  })
  @IsEnum(['today', 'date', 'dateRange'])
  dateFilter: 'today' | 'date' | 'dateRange';

  @ApiPropertyOptional({
    description: 'Start date (required for date and dateRange filters)',
    example: '2025-01-13'
  })
  @ValidateIf(o => o.dateFilter === 'date' || o.dateFilter === 'dateRange')
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({
    description: 'End date (required for dateRange filter)',
    example: '2025-01-20'
  })
  @ValidateIf(o => o.dateFilter === 'dateRange')
  @IsDateString()
  endDate?: string;

  @ApiProperty({
    enum: ['excel', 'pdf'],
    description: 'Export format',
    example: 'excel'
  })
  @IsEnum(['excel', 'pdf'])
  exportFormat: 'excel' | 'pdf';
}