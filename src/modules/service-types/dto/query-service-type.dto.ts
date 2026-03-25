/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsEnum, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { DefaultStatus } from '../../../shared/enums/status.enum';
import { ServiceAvailability } from '../../../shared/enums/service-availability.enum';
import { ServiceTypeEnum } from '../../../shared/enums/service-type.enum';

export class QueryServiceTypeDto {
  @ApiPropertyOptional({ default: 10, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;

  @ApiPropertyOptional({ default: 0, minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset?: number = 0;

  @ApiPropertyOptional({ description: 'Search keyword' })
  @IsOptional()
  @IsString()
  keyword?: string;

  @ApiPropertyOptional({ enum: ServiceTypeEnum, isArray: true })
  @IsOptional()
  @IsArray()
  @IsEnum(ServiceTypeEnum, { each: true })
  name?: ServiceTypeEnum[];

  @ApiPropertyOptional({ enum: DefaultStatus, isArray: true })
  @IsOptional()
  @IsArray()
  @IsEnum(DefaultStatus, { each: true })
  status?: DefaultStatus[];

  @ApiPropertyOptional({ enum: ServiceAvailability, isArray: true })
  @IsOptional()
  @IsArray()
  @IsEnum(ServiceAvailability, { each: true })
  availability?: ServiceAvailability[];
}

