/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty } from '@nestjs/swagger';

export class DashboardStatsDto {
  @ApiProperty({ description: 'Total zones count' })
  totalZones: number;

  @ApiProperty({ description: 'Zones added this month' })
  zonesThisMonth: number;

  @ApiProperty({ description: 'Active zones count' })
  activeZones: number;

  @ApiProperty({ description: 'Active zones added this week' })
  activeZonesThisWeek: number;

  @ApiProperty({ description: 'Total drivers count' })
  totalDrivers: number;

  @ApiProperty({ description: 'Online drivers count' })
  onlineDrivers: number;

  @ApiProperty({ description: 'Average wait time in minutes' })
  avgWaitTime: number;

  @ApiProperty({ description: 'Wait time improvement in minutes' })
  waitTimeImprovement: number;
}

