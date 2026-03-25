/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { IsEnum, IsOptional, IsDateString, IsArray, ValidateIf, IsString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { RideStatus } from '../../../shared/enums/ride-status.enum';

export class GenerateRideReportDto {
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

  @ApiPropertyOptional({
    enum: RideStatus,
    isArray: true,
    description: 'Filter by ride status (optional)',
    example: ['COMPLETED', 'CANCELLED']
  })
  @IsOptional()
  @IsArray()
  @IsEnum(RideStatus, { each: true })
  @Transform(({ obj }) => obj.rideStatus || obj.status) // Handle both rideStatus and status
  status?: RideStatus[];

  @ApiPropertyOptional({
    description: 'Payment method filter (optional, for compatibility)',
    example: 'CASH'
  })
  @IsOptional()
  @IsString()
  paymentMethod?: string;

  @ApiProperty({
    enum: ['excel', 'pdf'],
    description: 'Export format',
    example: 'excel'
  })
  @IsEnum(['excel', 'pdf'])
  exportFormat: 'excel' | 'pdf';
}