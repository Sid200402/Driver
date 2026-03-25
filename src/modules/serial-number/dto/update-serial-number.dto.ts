/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { BaseDto } from '../../../shared/dto/base.dto';
import { DefaultStatus } from '../../../shared/enums/status.enum';

export class UpdateSerialNumberDto extends BaseDto {
  @ApiPropertyOptional({ description: 'Module name' })
  @IsOptional()
  @IsString()
  moduleName: string;

  @ApiPropertyOptional({ description: 'Prefix for serial' })
  @IsOptional()
  @IsString()
  prefix: string;

  @ApiPropertyOptional({ description: 'Padding length', minimum: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  paddingLength: number;

  @ApiPropertyOptional({ enum: DefaultStatus })
  @IsOptional()
  @IsEnum(DefaultStatus)
  status: DefaultStatus;
}


