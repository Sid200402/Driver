/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { IsEnum, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';
import { DefaultStatus } from '../../../shared/enums/status.enum';

export class QueryMaintenanceDto {
  @IsString({ message: 'Search must be a string' })
  @IsOptional()
  search: string;

  @IsEnum(DefaultStatus, { each: true, message: 'Status must be a valid status' })
  @IsOptional()
  status: DefaultStatus[];

  @IsNumber({}, { message: 'Offset must be a number' })
  @Min(0, { message: 'Offset must be at least 0' })
  @IsOptional()
  offset: number;

  @IsNumber({}, { message: 'Limit must be a number' })
  @Min(1, { message: 'Limit must be at least 1' })
  @Max(100, { message: 'Limit must not exceed 100' })
  @IsOptional()
  limit: number;

  @IsString({ message: 'Sort field must be a string' })
  @IsOptional()
  sortBy: string;

  @IsString({ message: 'Sort order must be a string' })
  @IsOptional()
  sortOrder: 'ASC' | 'DESC';
}