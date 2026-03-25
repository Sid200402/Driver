/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsArray, IsEnum, IsOptional, IsUUID } from 'class-validator';
import { Transform, Type } from 'class-transformer';

import { DefaultStatus } from '../../../shared/enums/status.enum';
import { BannerType } from '../../../shared/enums/banner.enum';
import { PaginationDto } from 'src/shared/dto/pagination.dto';

export class QueryBannerDto extends PaginationDto {
  @ApiPropertyOptional({ enum: DefaultStatus, isArray: true })
  @IsOptional()
  @Transform(({ value }) => (Array.isArray(value) ? value : [value]), { toClassOnly: true })
  @IsEnum(DefaultStatus, { each: true })
  status?: DefaultStatus[];

  @ApiPropertyOptional({ description: 'Filter by category ID' })
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiPropertyOptional({ enum: BannerType })
  @IsOptional()
  @IsEnum(BannerType)
  categoryType?: BannerType;
}
