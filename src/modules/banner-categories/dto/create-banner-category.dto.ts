/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsUUID, MaxLength, MinLength } from 'class-validator';
import { DefaultStatus } from '../../../shared/enums/status.enum';
import { BannerType } from 'src/shared/enums/banner.enum';

export class CreateBannerCategoryDto {
  @ApiProperty({ description: 'Category title', maxLength: 200 })
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title:BannerType;

  @ApiPropertyOptional({ enum: DefaultStatus, description: 'Category status', default: DefaultStatus.PENDING })
  @IsOptional()
  @IsEnum(DefaultStatus)
  status: DefaultStatus;

  @ApiPropertyOptional({ description: 'Created by user ID (auto-filled)' })
  @IsOptional()
  @IsUUID()
  createdBy: string;

  @ApiPropertyOptional({ description: 'Updated by user ID (auto-filled)' })
  @IsOptional()
  @IsUUID()
  updatedBy: string;
}
