/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsLatitude, IsLongitude, IsOptional, IsString } from 'class-validator';

export class UpdateDriverLocationDto {
  @ApiProperty({ description: 'Driver latitude' })
  @IsLatitude()
  latitude: number;

  @ApiProperty({ description: 'Driver longitude' })
  @IsLongitude()
  longitude: number;

  @ApiPropertyOptional({ description: 'Address' })
  @IsOptional()
  @IsString()
  address: string;

  @ApiPropertyOptional({ description: 'City' })
  @IsOptional()
  @IsString()
  city: string;

  @ApiPropertyOptional({ description: 'State' })
  @IsOptional()
  @IsString()
  state: string;

  @ApiPropertyOptional({ description: 'Pincode' })
  @IsOptional()
  @IsString()
  pincode: string;
}

