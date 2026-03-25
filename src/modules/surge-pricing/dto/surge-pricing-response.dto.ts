/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty } from '@nestjs/swagger';
import { SurgeStatus } from '../entities/surge-pricing.entity';

export class SurgePricingResponseDto {
  @ApiProperty({ description: 'Unique identifier for surge pricing' })
  id: string;

  @ApiProperty({ description: 'Location or zone name' })
  location: string;

  @ApiProperty({ description: 'Price multiplier (1.2x, 2.5x, etc.)' })
  multiplier: number;

  @ApiProperty({ description: 'Surge start time' })
  startTime: Date;

  @ApiProperty({ description: 'Surge end time' })
  endTime: Date | null;

  @ApiProperty({ description: 'Reason for surge pricing' })
  reason: string;

  @ApiProperty({ description: 'Current status of surge pricing', enum: SurgeStatus })
  status: SurgeStatus;

  @ApiProperty({ description: 'Base price before surge' })
  basePrice: number;

  @ApiProperty({ description: 'Price after surge multiplier' })
  surgePrice: number;

  @ApiProperty({ description: 'Zone or area ID' })
  zoneId: string | null;

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt: Date;

  @ApiProperty({ description: 'Last update timestamp' })
  updatedAt: Date;
}

export class SurgePricingListResponseDto {
  @ApiProperty({ type: [SurgePricingResponseDto] })
  data: SurgePricingResponseDto[];

  @ApiProperty({ description: 'Total count of records' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Items per page' })
  limit: number;
}

