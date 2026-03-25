/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

export class RatingResponseDto {
  @ApiProperty({ example: 'uuid-string' })
  @Expose()
  id: string;

  @ApiProperty({ example: 'uuid-string' })
  @Expose()
  rideId: string;

  @ApiProperty({ example: 4.5 })
  @Expose()
  rating: number;

  @ApiPropertyOptional({ example: 'Great driver, very professional!' })
  @Expose()
  feedback?: string;

  @ApiProperty()
  @Expose()
  createdAt: Date;
}

export class UserRatingStatsDto {
  @ApiProperty({ example: 4.2 })
  @Expose()
  averageRating: number;

  @ApiProperty({ example: 150 })
  @Expose()
  totalRatings: number;

  @ApiProperty({ example: 85 })
  @Expose()
  fiveStarCount: number;

  @ApiProperty({ example: 45 })
  @Expose()
  fourStarCount: number;

  @ApiProperty({ example: 15 })
  @Expose()
  threeStarCount: number;

  @ApiProperty({ example: 3 })
  @Expose()
  twoStarCount: number;

  @ApiProperty({ example: 2 })
  @Expose()
  oneStarCount: number;
}

export class RideRatingDetailsDto {
  @ApiProperty({ type: RatingResponseDto })
  @Expose()
  @Type(() => RatingResponseDto)
  userRating?: RatingResponseDto;

  @ApiProperty({ type: RatingResponseDto })
  @Expose()
  @Type(() => RatingResponseDto)
  driverRating?: RatingResponseDto;
}