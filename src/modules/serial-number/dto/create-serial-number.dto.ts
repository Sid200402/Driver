/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { BaseDto } from '../../../shared/dto/base.dto';
import { DefaultStatus } from '../../../shared/enums/status.enum';

export class CreateSerialNumberDto extends BaseDto {
  @ApiProperty({ description: 'Module name' })
  @IsString()
  moduleName: string;

  @ApiPropertyOptional({ description: 'Prefix for serial', default: '' })
  @IsOptional()
  @IsString()
  prefix: string;

  @ApiPropertyOptional({ description: 'Padding length', default: 3, minimum: 1 })
  @IsOptional()
  @IsInt()
  @Min(1)
  paddingLength: number;

  @ApiPropertyOptional({ enum: DefaultStatus, default: DefaultStatus.ACTIVE })
  @IsOptional()
  @IsEnum(DefaultStatus)
  status: DefaultStatus = DefaultStatus.ACTIVE;
}


