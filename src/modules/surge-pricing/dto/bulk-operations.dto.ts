/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsEnum, IsUUID } from 'class-validator';
import { SurgeStatus } from '../entities/surge-pricing.entity';

export class BulkUpdateStatusDto {
  @ApiProperty({ description: 'Array of surge pricing IDs', type: [String] })
  @IsArray()
  @IsUUID('4', { each: true })
  ids: string[];

  @ApiProperty({ description: 'New status to apply', enum: SurgeStatus })
  @IsEnum(SurgeStatus)
  status: SurgeStatus;
}

export class BulkDeleteDto {
  @ApiProperty({ description: 'Array of surge pricing IDs to delete', type: [String] })
  @IsArray()
  @IsUUID('4', { each: true })
  ids: string[];
}

