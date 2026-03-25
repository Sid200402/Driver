/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';

export enum IdCardSide {
  FRONT = 'front',
  BACK = 'back'
}

export class IdCardDto {
  @ApiProperty({ enum: IdCardSide, description: 'ID card side to generate' })
  @IsEnum(IdCardSide)
  side: IdCardSide;

  @ApiProperty({ description: 'Format for download', enum: ['pdf', 'png'], default: 'pdf' })
  @IsOptional()
  @IsEnum(['pdf', 'png'])
  format?: 'pdf' | 'png' = 'pdf';
}

export class IdCardResponseDto {
  @ApiProperty({ description: 'Base64 encoded image or PDF buffer' })
  data: string;

  @ApiProperty({ description: 'Content type' })
  contentType: string;

  @ApiProperty({ description: 'Filename for download' })
  filename: string;
}