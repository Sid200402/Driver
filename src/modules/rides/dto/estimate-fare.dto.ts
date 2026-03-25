/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsEnum, IsNotEmpty, IsNumber, IsOptional, IsUUID, Min } from 'class-validator';
import { TripType } from '../../../shared/enums/trip-type.enum';

export class EstimateFareDto {
  @ApiProperty({ description: 'Service Type ID' })
  @IsUUID()
  @IsNotEmpty()
  serviceId: string;

  @ApiProperty({ description: 'Vehicle Type ID' })
  @IsUUID()
  @IsNotEmpty()
  vehicleTypeId: string;

  @ApiProperty({ description: 'Transmission Type ID' })
  @IsUUID()
  @IsNotEmpty()
  transmissionTypeId: string;

  @ApiPropertyOptional({ description: 'Trip type (ONE_WAY/TWO_WAY for outstation)', enum: TripType })
  @IsOptional()
  @IsEnum(TripType)
  tripType?: TripType;

  @ApiPropertyOptional({ description: 'Number of hours (for hourly booking)' })
  @IsOptional()
  @IsNumber()
  @Min(1)
  hours?: number;

  @ApiPropertyOptional({ description: 'Number of days (for daily booking)' })
  @IsOptional()
  @IsNumber()
  @Min(1)
  days?: number;

  @ApiPropertyOptional({ description: 'Ride start time (ISO format) - for day/night calculation' })
  @IsOptional()
  @IsDateString()
  startTime?: string;

  @ApiPropertyOptional({ description: 'Promo code ID' })
  @IsOptional()
  @IsUUID()
  promoCodeId?: string;
}
