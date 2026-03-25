/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsNumber, Min } from 'class-validator';
import { BaseDto } from '../../../shared/dto/base.dto';
import { DefaultStatus } from '../../../shared/enums/status.enum';

export class CreateTransmissionTypeDto extends BaseDto {
  @ApiProperty({ description: 'Transmission type (Manual/Automatic/CVT/DCT/Semi-Automatic)' })
  @IsString()
  type: string;

  @ApiPropertyOptional({ description: 'Description' })
  @IsOptional()
  @IsString()
  description: string;

  @ApiPropertyOptional({ enum: DefaultStatus, default: DefaultStatus.ACTIVE })
  @IsOptional()
  @IsEnum(DefaultStatus)
  status: DefaultStatus = DefaultStatus.ACTIVE;

  @ApiPropertyOptional()
  @IsNumber({}, { message: 'Fare must be a number' })
  @Min(0, { message: 'Fare must be at least 0' })
  @IsOptional()
  fare: number;
}


