/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { IsString, IsUUID, IsInt, IsOptional, Min, IsNotEmpty, IsEnum, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { DefaultStatus } from '../../../shared/enums/status.enum';

export class CreateFaqDto {
  @IsString()
  question: string;

  @IsString()
  answer: string;

  @IsNotEmpty()
  categoryId: string;

  @IsInt()
  @Min(0)
  @IsOptional()
  order: number;

  @IsOptional()
  createdBy: string;

  @IsOptional()
  updatedBy: string;
}

export class UpdateFaqDto {
  @IsString()
  @IsOptional()
  question: string;

  @IsString()
  @IsOptional()
  answer: string;


  @IsOptional()
  categoryId: string;

  @IsInt()
  @Min(0)
  @IsOptional()
  order: number;

  @IsOptional()
  updatedBy: string;
}

export class QueryFaqDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  offset: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit: number;

  @IsOptional()
  @IsEnum(DefaultStatus)
  status: DefaultStatus;

  @IsOptional()
  @IsUUID()
  categoryId: string;

  @IsOptional()
  @IsString()
  search: string;
}

export class ReorderFaqItemDto {
  @IsString()
  id: string;

  @IsInt()
  @Min(0)
  order: number;
}

export class BulkReorderFaqDto {
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ReorderFaqItemDto)
  items: ReorderFaqItemDto[];

  @IsOptional()
  updatedBy: string;
}
