/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty } from '@nestjs/swagger';
import { DefaultStatus } from '../../../shared/enums/status.enum';

export class ZoneResponseDto {
  @ApiProperty({ description: 'Zone unique identifier' })
  id: string;

  @ApiProperty({ description: 'Zone name' })
  name: string;

  @ApiProperty({ description: 'Zone code (e.g., DT01, SB02)' })
  code: string;

  @ApiProperty({ description: 'City name' })
  city: string;

  @ApiProperty({ description: 'Zone boundaries as GeoJSON polygon' })
  boundaries: object;

  @ApiProperty({ description: 'Base price per km for this zone' })
  basePricePerKm: number;

  @ApiProperty({ description: 'Minimum fare for this zone' })
  minimumFare: number;

  @ApiProperty({ description: 'Zone status', enum: DefaultStatus })
  status: DefaultStatus;

  @ApiProperty({ description: 'Zone priority for driver matching' })
  priority: number;

  @ApiProperty({ description: 'Creation timestamp' })
  createdAt: Date;

  @ApiProperty({ description: 'Last update timestamp' })
  updatedAt: Date;
}

export class ZoneListResponseDto {
  @ApiProperty({ type: [ZoneResponseDto] })
  data: ZoneResponseDto[];

  @ApiProperty({ description: 'Total count of records' })
  total: number;

  @ApiProperty({ description: 'Current page number' })
  page: number;

  @ApiProperty({ description: 'Items per page' })
  limit: number;
}

