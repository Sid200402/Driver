/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { IsOptional, IsArray, IsString, IsDateString, IsEnum, IsNumber, ValidateNested } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

class AmountRange {
  @ApiPropertyOptional({ description: 'Minimum amount' })
  @IsOptional()
  @IsNumber()
  min?: number;

  @ApiPropertyOptional({ description: 'Maximum amount' })
  @IsOptional()
  @IsNumber()
  max?: number;
}

export class GenerateRechargeReportDto {
  @ApiPropertyOptional({ description: 'Start date for the report' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for the report' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ description: 'Filter by specific account ID' })
  @IsOptional()
  @IsString()
  accountId?: string;

  @ApiPropertyOptional({ 
    description: 'Payment methods to include',
    isArray: true
  })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  paymentMethod?: string[];

  @ApiPropertyOptional({ 
    description: 'Amount range filter',
    type: AmountRange
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => AmountRange)
  amountRange?: AmountRange;

  @ApiPropertyOptional({ 
    description: 'Export format',
    enum: ['excel', 'pdf'],
    default: 'excel'
  })
  @IsOptional()
  @IsEnum(['excel', 'pdf'])
  format?: 'excel' | 'pdf' = 'excel';
}