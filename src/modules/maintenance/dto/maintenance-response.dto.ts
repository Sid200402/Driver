/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { DefaultStatus } from '../../../shared/enums/status.enum';

export class MaintenanceConfigResponseDto {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  isEnabled: boolean;

  @ApiProperty()
  @Expose()
  currentMessage: string;

  @ApiProperty()
  @Expose()
  allowAdminAccess: boolean;

  @ApiProperty({ type: [String] })
  @Expose()
  whitelistedIps: string[];

  @ApiProperty()
  @Expose()
  scheduledStartTime: Date;

  @ApiProperty()
  @Expose()
  scheduledEndTime: Date;

  @ApiProperty({ enum: DefaultStatus })
  @Expose()
  status: DefaultStatus;

  @ApiProperty()
  @Expose()
  createdAt: Date;

  @ApiProperty()
  @Expose()
  updatedAt: Date;
}

export class MaintenanceHistoryResponseDto {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  message: string;

  @ApiProperty()
  @Expose()
  startTime: Date;

  @ApiProperty()
  @Expose()
  endTime: Date;

  @ApiProperty()
  @Expose()
  reason: string;

  @ApiProperty()
  @Expose()
  estimatedDurationMinutes: number;

  @ApiProperty()
  @Expose()
  actualDurationMinutes: number;

  @ApiProperty()
  @Expose()
  allowAdminAccess: boolean;

  @ApiProperty({ type: [String] })
  @Expose()
  whitelistedIps: string[];

  @ApiProperty()
  @Expose()
  actualStartTime: Date;

  @ApiProperty()
  @Expose()
  actualEndTime: Date;

  @ApiProperty()
  @Expose()
  isCompleted: boolean;

  @ApiProperty({ enum: DefaultStatus })
  @Expose()
  status: DefaultStatus;

  @ApiProperty()
  @Expose()
  createdAt: Date;

  @ApiProperty()
  @Expose()
  updatedAt: Date;
}

export class MaintenanceEnableResponseDto {
  @ApiProperty({ type: MaintenanceConfigResponseDto })
  @Expose()
  @Type(() => MaintenanceConfigResponseDto)
  config: MaintenanceConfigResponseDto;

  @ApiProperty({ type: MaintenanceHistoryResponseDto })
  @Expose()
  @Type(() => MaintenanceHistoryResponseDto)
  history: MaintenanceHistoryResponseDto;
}

export class MaintenanceHistoryPaginationResponseDto {
  @ApiProperty({ type: [MaintenanceHistoryResponseDto] })
  @Expose()
  @Type(() => MaintenanceHistoryResponseDto)
  data: MaintenanceHistoryResponseDto[];

  @ApiProperty()
  @Expose()
  total: number;
}