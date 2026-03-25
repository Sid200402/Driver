/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsEmail, IsEnum, IsOptional, IsString, Matches } from 'class-validator';
import { BaseDto } from '../../../shared/dto/base.dto';
import { DefaultStatus } from '../../../shared/enums/status.enum';

export class CreateEmergencyConfigDto extends BaseDto {
  @ApiProperty({ description: 'Maintenance message' })
  @IsString()
  message: string;

  @ApiProperty({ description: 'Time from (HH:mm:ss)' })
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]$/)
  timeFrom: string;

  @ApiProperty({ description: 'Time to (HH:mm:ss)' })
  @Matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]:[0-5][0-9]$/)
  timeTo: string;

  @ApiProperty({ description: 'Contact email' })
  @IsEmail()
  contactEmail: string;

  @ApiPropertyOptional({ description: 'Is enabled', default: false })
  @IsOptional()
  @IsBoolean()
  isEnabled: boolean;

  @ApiPropertyOptional({ enum: DefaultStatus, default: DefaultStatus.ACTIVE })
  @IsOptional()
  @IsEnum(DefaultStatus)
  status: DefaultStatus = DefaultStatus.ACTIVE;
}


