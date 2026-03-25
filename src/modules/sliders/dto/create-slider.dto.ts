/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  Min,
} from 'class-validator';
import { BaseDto } from '../../../shared/dto/base.dto';
import {
  SliderStatus,
  SliderType,
} from '../../../shared/enums/slider.enum';

export class CreateSliderDto extends BaseDto {
  @ApiProperty({ description: 'Slider title', maxLength: 200 })
  @IsString()
  @MaxLength(200)
  title: string;

  @ApiPropertyOptional({ description: 'Slider description' })
  @IsOptional()
  @IsString()
  description: string;

  @ApiProperty({ description: 'Image URL', maxLength: 500 })
  @IsUrl()
  @MaxLength(500)
  imageUrl: string;

  @ApiPropertyOptional({ description: 'Button text', maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  buttonText: string;

  @ApiPropertyOptional({ enum: SliderType, default: SliderType.BANNER })
  @IsOptional()
  @IsEnum(SliderType)
  type: SliderType = SliderType.BANNER;

  @ApiPropertyOptional({ enum: SliderStatus, default: SliderStatus.ACTIVE })
  @IsOptional()
  @IsEnum(SliderStatus)
  status: SliderStatus = SliderStatus.ACTIVE;

  @ApiPropertyOptional({ description: 'Sort order', default: 0, minimum: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  sortOrder: number = 0;
}


