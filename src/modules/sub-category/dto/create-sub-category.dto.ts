/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';
import { BaseDto } from '../../../shared/dto/base.dto';

export class CreateSubCategoryDto extends BaseDto {
  @IsNotEmpty()
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  desc: string;

  @IsOptional()
  @IsString()
  image: string;

  @IsNotEmpty()
  @IsUUID()
  categoryId: string;
}


