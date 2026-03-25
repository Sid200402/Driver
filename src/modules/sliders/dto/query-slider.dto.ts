/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsArray, IsEnum, IsOptional } from 'class-validator';
import { QueryBaseDto } from '../../../shared/dto/query-base.dto';
import {
  SliderStatus,
  SliderType,
} from '../../../shared/enums/slider.enum';

export class QuerySliderDto extends QueryBaseDto {
  @ApiPropertyOptional({
    enum: SliderStatus,
    isArray: true,
    description: 'Filter by status array',
  })
  @IsOptional()
  @IsArray()
  @IsEnum(SliderStatus, { each: true })
  @Transform(({ value }): SliderStatus[] =>
    Array.isArray(value) ? value : [value],
  )
  status: SliderStatus[];

  @ApiPropertyOptional({
    enum: SliderType,
    isArray: true,
    description: 'Filter by type array',
  })
  @IsOptional()
  @IsArray()
  @IsEnum(SliderType, { each: true })
  @Transform(({ value }): SliderType[] =>
    Array.isArray(value) ? value : [value],
  )
  type: SliderType[];
}


