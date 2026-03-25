/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsInt, IsNumber, IsOptional, IsString, MaxLength, Min, IsArray, IsUUID } from 'class-validator';
import { BaseDto } from '../../../shared/dto/base.dto';
import { DefaultStatus } from '../../../shared/enums/status.enum';

export class CreateVehicleTypeDto {
  @ApiProperty({ description: 'Vehicle type name', maxLength: 100 })
  @IsString()
  @MaxLength(100)
  name: string;

  @ApiPropertyOptional({ description: 'Vehicle type icon URL' })
  @IsOptional()
  @IsString()
  icon: string;

  @ApiPropertyOptional()
  @IsNumber({}, { message: 'multiplier must be a number' })
  @Min(0.1, { message: 'multiplier must be at least 0.1' })
  @IsOptional()
  fare: number;

  @ApiProperty({ description: 'Minimum seats', minimum: 1 })
  @IsInt()
  @Min(1)
  minSeats: number;

  @ApiProperty({ description: 'Maximum seats', minimum: 1 })
  @IsInt()
  @Min(1)
  maxSeats: number;

  @ApiPropertyOptional({ description: 'Vehicle type description' })
  @IsOptional()
  @IsString()
  description: string;

  @ApiPropertyOptional({ enum: DefaultStatus, default: DefaultStatus.ACTIVE })
  @IsOptional()
  @IsEnum(DefaultStatus)
  status: DefaultStatus = DefaultStatus.ACTIVE;

  @ApiPropertyOptional({ description: 'Array of transmission type IDs', type: [String] })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  transmissionTypeIds?: string[];
}

