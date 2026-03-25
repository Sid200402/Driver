/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { IsString, IsInt, IsOptional, Min, IsArray, ValidateNested, IsEnum } from 'class-validator';
import { Type } from 'class-transformer';
import { FaqType } from '../../../shared/enums/faq-type.enum';

export class CreateFaqCategoryDto {
  @IsString()
  name: string;

  @IsEnum(FaqType)
  type: FaqType;

  @IsString()
  @IsOptional()
  description: string;

  @IsInt()
  @Min(0)
  @IsOptional()
  order: number;

  @IsOptional()
  createdBy: string;

  @IsOptional()
  updatedBy: string;
}

export class UpdateFaqCategoryDto {
  @IsString()
  @IsOptional()
  name: string;

  @IsEnum(FaqType)
  @IsOptional()
  type: FaqType;

  @IsString()
  @IsOptional()
  description: string;

  @IsInt()
  @Min(0)
  @IsOptional()
  order: number;

  @IsOptional()
  updatedBy: string;
}

export class ReorderItemDto {
  @IsString()
  id: string;

  @IsInt()
  @Min(0)
  order: number;
}

export class BulkReorderFaqCategoryDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ReorderItemDto)
  items: ReorderItemDto[];

  @IsOptional()
  updatedBy: string;
}
