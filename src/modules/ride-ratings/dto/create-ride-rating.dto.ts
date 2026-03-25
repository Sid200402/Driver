/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { IsNumber, Min, Max, IsOptional, IsString, MaxLength } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateRideRatingDto {
  @ApiProperty({
    description: 'Rating value from 1 to 5',
    minimum: 1,
    maximum: 5,
    example: 4.5,
  })
  @IsNumber()
  @Min(1)
  @Max(5)
  rating: number;

  @ApiPropertyOptional({
    description: 'Optional feedback text',
    maxLength: 500,
    example: 'Great driver, very professional and punctual!',
  })
  @IsString()
  @IsOptional()
  @MaxLength(500)
  feedback?: string;
}
