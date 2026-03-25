/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsUUID, IsOptional, IsNumber, IsEnum, IsDateString, Min, Max } from 'class-validator';
import { TripType } from '../../../shared/enums/trip-type.enum';

export class CalculateCommissionDto {
  @ApiProperty({ description: 'Service type ID' })
  @IsUUID()
  serviceTypeId: string;

  @ApiProperty({ description: 'Vehicle type ID' })
  @IsUUID()
  vehicleTypeId: string;

  @ApiProperty({ description: 'Transmission type ID' })
  @IsUUID()
  transmissionTypeId: string;

  @ApiPropertyOptional({ description: 'Trip type (ONE_WAY/TWO_WAY)', enum: TripType })
  @IsOptional()
  @IsEnum(TripType)
  tripType?: TripType;

  @ApiPropertyOptional({ description: 'Number of hours (1-12)', minimum: 1, maximum: 12 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  @Max(12)
  hours?: number;

  @ApiPropertyOptional({ description: 'Number of days', minimum: 1 })
  @IsOptional()
  @IsNumber()
  @Min(1)
  days?: number;

  @ApiPropertyOptional({ description: 'Scheduled start time for day/night calculation' })
  @IsOptional()
  @IsDateString()
  scheduledAt?: string;
}