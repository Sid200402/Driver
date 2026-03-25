/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsDateString, IsEnum, IsLatitude, IsLongitude, IsNotEmpty, IsNumber, IsOptional, IsString, IsUUID, Min } from 'class-validator';
import { TripType } from '../../../shared/enums/trip-type.enum';

export class BookRideDto {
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

  @ApiProperty({ description: 'Pickup location address' })
  @IsString()
  @IsNotEmpty()
  pickupLocation: string;

  @ApiProperty({ description: 'Pickup latitude' })
  @IsLatitude()
  pickupLatitude: number;

  @ApiProperty({ description: 'Pickup longitude' })
  @IsLongitude()
  pickupLongitude: number;

  @ApiProperty({ description: 'Dropoff location address' })
  @IsString()
  @IsNotEmpty()
  dropoffLocation: string;

  @ApiProperty({ description: 'Dropoff latitude' })
  @IsLatitude()
  dropoffLatitude: number;

  @ApiProperty({ description: 'Dropoff longitude' })
  @IsLongitude()
  dropoffLongitude: number;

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

  @ApiPropertyOptional({ description: 'Scheduled date & time (ISO format)' })
  @IsOptional()
  @IsDateString()
  scheduledAt?: string;

  @ApiPropertyOptional({ description: 'Is this an immediate booking (book now). If true, status will be SEARCHING regardless of scheduledAt' })
  @IsOptional()
  @IsBoolean()
  isImmediate?: boolean;

  @ApiPropertyOptional({ description: 'Promo code ID' })
  @IsOptional()
  @IsUUID()
  promoCodeId?: string;

  @ApiPropertyOptional({ description: 'Special instructions for driver' })
  @IsOptional()
  @IsString()
  specialInstructions?: string;
}
