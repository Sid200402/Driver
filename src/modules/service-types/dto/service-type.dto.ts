/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { IsOptional, IsString, IsNumber, IsEnum, Min, IsArray, IsUUID, IsBoolean, IsObject } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ServiceAvailability } from '../../../shared/enums/service-availability.enum';
import { ServiceTypeEnum } from '../../../shared/enums/service-type.enum';

export class CreateServiceTypeDto {
  @ApiProperty()
  @IsString({ message: 'Service type name must be a string' })
  name: string;

  @ApiPropertyOptional()
  @IsString({ message: 'Description must be a string' })
  @IsOptional()
  description: string;

  @ApiPropertyOptional()
  @IsString({ message: 'Icon must be a string' })
  @IsOptional()
  icon: string;

  @ApiPropertyOptional()
  @IsNumber({}, { message: 'Base fare must be a number' })
  @Min(0, { message: 'Base fare must be at least 0' })
  @IsOptional()
  baseFare: number;

  @ApiPropertyOptional()
  @IsNumber({}, { message: 'Per hour night price must be a number' })
  @Min(0)
  @IsOptional()
  perHourNightPrice: number;

  @ApiPropertyOptional()
  @IsNumber({}, { message: 'Cancellation fee must be a number' })
  @Min(0)
  @IsOptional()
  cancellationFee: number;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  regionalPricingEnabled: boolean;

  @ApiPropertyOptional()
  @IsString({ message: 'Day start time must be a string' })
  @IsOptional()
  dayStartTime: string;

  @ApiPropertyOptional()
  @IsString({ message: 'Night start time must be a string' })
  @IsOptional()
  nightStartTime: string;

  @ApiPropertyOptional()
  @IsNumber({}, { message: 'One way multiplier must be a number' })
  @Min(0.1, { message: 'One way multiplier must be at least 0.1' })
  @IsOptional()
  oneWayMultiplier: number;

  @ApiPropertyOptional()
  @IsNumber({}, { message: 'Two way multiplier must be a number' })
  @Min(0.1, { message: 'Two way multiplier must be at least 0.1' })
  @IsOptional()
  twoWayMultiplier: number;

  @ApiPropertyOptional({ description: 'Enable ride type selection (ONE_WAY/TWO_WAY)' })
  @IsBoolean()
  @IsOptional()
  isRideType: boolean;

  @ApiPropertyOptional({ description: 'Enable hourly booking' })
  @IsBoolean()
  @IsOptional()
  isHour: boolean;

  @ApiPropertyOptional({ description: 'Enable daily booking' })
  @IsBoolean()
  @IsOptional()
  isDay: boolean;

  @ApiPropertyOptional({ enum: ServiceAvailability })
  @IsEnum(ServiceAvailability, { message: 'Availability must be a valid enum value' })
  @IsOptional()
  availability: ServiceAvailability;

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsUUID('4', { each: true, message: 'Each city ID must be a valid UUID' })
  @IsOptional()
  cityIds: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsUUID('4', { each: true })
  @IsOptional()
  vehicleTypeIds: string[];

  @IsOptional()
  createdBy: string;

  @IsOptional()
  updatedBy: string;
}

export class UpdateServiceTypeDto {
  @ApiPropertyOptional()
  @IsString({ message: 'Service type name must be a string' })
  @IsOptional()
  name: string;

  @ApiPropertyOptional()
  @IsString({ message: 'Description must be a string' })
  @IsOptional()
  description: string;

  @ApiPropertyOptional()
  @IsString({ message: 'Icon must be a string' })
  @IsOptional()
  icon: string;

  @ApiPropertyOptional()
  @IsNumber({}, { message: 'Base fare must be a number' })
  @Min(0, { message: 'Base fare must be at least 0' })
  @IsOptional()
  baseFare: number;

  @ApiPropertyOptional()
  @IsNumber({}, { message: 'Per hour night price must be a number' })
  @Min(0)
  @IsOptional()
  perHourNightPrice: number;

  @ApiPropertyOptional()
  @IsNumber({}, { message: 'Cancellation fee must be a number' })
  @Min(0)
  @IsOptional()
  cancellationFee: number;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  regionalPricingEnabled: boolean;

  @ApiPropertyOptional()
  @IsString({ message: 'Day start time must be a string' })
  @IsOptional()
  dayStartTime: string;

  @ApiPropertyOptional()
  @IsString({ message: 'Night start time must be a string' })
  @IsOptional()
  nightStartTime: string;

  @ApiPropertyOptional()
  @IsNumber({}, { message: 'One way multiplier must be a number' })
  @Min(0.1, { message: 'One way multiplier must be at least 0.1' })
  @IsOptional()
  oneWayMultiplier: number;

  @ApiPropertyOptional()
  @IsNumber({}, { message: 'Two way multiplier must be a number' })
  @Min(0.1, { message: 'Two way multiplier must be at least 0.1' })
  @IsOptional()
  twoWayMultiplier: number;

  @ApiPropertyOptional({ description: 'Enable ride type selection (ONE_WAY/TWO_WAY)' })
  @IsBoolean()
  @IsOptional()
  isRideType: boolean;

  @ApiPropertyOptional({ description: 'Enable hourly booking' })
  @IsBoolean()
  @IsOptional()
  isHour: boolean;

  @ApiPropertyOptional({ description: 'Enable daily booking' })
  @IsBoolean()
  @IsOptional()
  isDay: boolean;

  @ApiPropertyOptional({ enum: ServiceAvailability })
  @IsEnum(ServiceAvailability, { message: 'Availability must be a valid enum value' })
  @IsOptional()
  availability: ServiceAvailability;

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsUUID('4', { each: true, message: 'Each city ID must be a valid UUID' })
  @IsOptional()
  cityIds: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsUUID('4', { each: true })
  @IsOptional()
  vehicleTypeIds: string[];

  @IsOptional()
  createdBy: string;

  @IsOptional()
  updatedBy: string;
}
