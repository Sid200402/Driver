/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { IsArray, IsBoolean, IsDateString, IsEnum, IsNumber, IsOptional, IsString } from 'class-validator';
import { DefaultStatus } from '../../../shared/enums/status.enum';

export class CreateMaintenanceDto {
  @IsString()
  message: string;

  @IsDateString()
  startTime: string;

  @IsDateString()
  endTime: string;

  @IsNumber()
  estimatedDurationMinutes: number;

  @IsOptional()
  @IsString()
  reason: string;

  @IsOptional()
  @IsBoolean()
  allowAdminAccess: boolean;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  whitelistedIps: string[];
}

export class UpdateMaintenanceConfigDto {
  @IsOptional()
  @IsBoolean()
  isEnabled: boolean;

  @IsOptional()
  @IsString()
  currentMessage: string;

  @IsOptional()
  @IsEnum(DefaultStatus)
  status: DefaultStatus;
}