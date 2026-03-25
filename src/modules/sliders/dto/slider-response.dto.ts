/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import {
  BaseResponseDto,
  PaginatedResponseDto,
} from '../../../shared/dto/base-response.dto';
import {
  SliderStatus,
  SliderType,
} from '../../../shared/enums/slider.enum';

export class SliderResponseDto extends BaseResponseDto {
  @ApiProperty()
  @Expose()
  title: string;

  @ApiProperty()
  @Expose()
  description: string;

  @ApiProperty()
  @Expose()
  imageUrl: string;

  @ApiProperty({ enum: SliderType })
  @Expose()
  type: SliderType;

  @ApiProperty({ enum: SliderStatus })
  @Expose()
  status: SliderStatus;

  @ApiProperty()
  @Expose()
  sortOrder: number;
}

export class SliderListResponseDto extends PaginatedResponseDto<SliderResponseDto> {
  @ApiProperty({ type: [SliderResponseDto] })
  @Expose()
  @Type(() => SliderResponseDto)
  declare data: SliderResponseDto[];
}


