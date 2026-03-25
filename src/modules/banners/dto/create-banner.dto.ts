/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsInt, IsOptional, IsString, IsUUID, MaxLength, Min, MinLength, IsUrl } from 'class-validator';
import { DefaultStatus } from '../../../shared/enums/status.enum';

export class CreateBannerDto {
  @ApiProperty({ description: 'Banner title', maxLength: 200 })
  @IsString({ message: 'Title must be a string' })
  @MinLength(1, { message: 'Title cannot be empty' })
  @MaxLength(200, { message: 'Title cannot exceed 200 characters' })
  title: string;

  @ApiProperty({ description: 'Banner image URL', maxLength: 500 })
  @IsString({ message: 'Image URL must be a string' })
  @MaxLength(500, { message: 'Image URL cannot exceed 500 characters' })
  imageUrl: string;

  @ApiProperty({ description: 'Category ID' })
  @IsUUID(4, { message: 'Category ID must be a valid UUID' })
  categoryId: string;

  @ApiPropertyOptional({ enum: DefaultStatus, description: 'Banner status', default: DefaultStatus.PENDING })
  @IsOptional()
  @IsEnum(DefaultStatus, { message: 'Status must be a valid DefaultStatus value' })
  status: DefaultStatus;

  @ApiPropertyOptional({ description: 'Created by user ID (auto-filled)' })
  @IsOptional()
  @IsUUID(4, { message: 'Created by must be a valid UUID' })
  createdBy: string;

  @ApiPropertyOptional({ description: 'Updated by user ID (auto-filled)' })
  @IsOptional()
  @IsUUID(4, { message: 'Updated by must be a valid UUID' })
  updatedBy: string;
}
