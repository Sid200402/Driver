/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsNumber, IsEnum } from 'class-validator';
import { QueryBaseDto } from '../../../shared/dto/query-base.dto';
import { DefaultStatus } from '../../../shared/enums/status.enum';

export class QueryZoneDto extends QueryBaseDto {
  @ApiPropertyOptional({ description: 'Filter by zone name' })
  @IsOptional()
  @IsString()
  name: string;

  @ApiPropertyOptional({ description: 'Filter by zone code' })
  @IsOptional()
  @IsString()
  code: string;

  @ApiPropertyOptional({ description: 'Filter by city ID' })
  @IsOptional()
  @IsString()
  cityId: string;

  @ApiPropertyOptional({ description: 'Filter by status', enum: DefaultStatus })
  @IsOptional()
  @IsEnum(DefaultStatus)
  status: DefaultStatus;

  @ApiPropertyOptional({ description: 'Minimum base price filter' })
  @IsOptional()
  @IsNumber()
  minBasePrice: number;

  @ApiPropertyOptional({ description: 'Maximum base price filter' })
  @IsOptional()
  @IsNumber()
  maxBasePrice: number;
}

