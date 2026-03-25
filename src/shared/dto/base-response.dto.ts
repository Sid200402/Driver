/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose, Transform } from 'class-transformer';

export abstract class BaseResponseDto {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  @Transform(({ value }) =>
    new Date(value as string | number | Date).toISOString(),
  )
  createdAt: Date;

  @ApiProperty()
  @Expose()
  @Transform(({ value }) =>
    new Date(value as string | number | Date).toISOString(),
  )
  updatedAt: Date;

  @Exclude()
  createdBy: string;

  @Exclude()
  updatedBy: string;
}

export class PaginatedResponseDto<T> {
  @ApiProperty()
  @Expose()
  @Transform(({ obj }) => obj.data || [])
  data: T[];

  @ApiProperty()
  @Expose()
  total: number;
}

export class EmptyResponseDto {
  @ApiProperty({ example: {} })
  @Expose()
  data: Record<string, never>;
}


