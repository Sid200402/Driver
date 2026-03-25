/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { IsArray, IsBoolean, IsDateString, IsEnum, IsNumber, IsOptional, IsString } from 'class-validator';
import { DefaultStatus } from '../../../shared/enums/status.enum';

export class CreateMaintenanceHistoryDto {
  @IsOptional()
  @IsString()
  message: string;

  @IsDateString()
  startTime: string;

  @IsOptional()
  @IsDateString()
  endTime: string;

  @IsOptional()
  @IsString()
  reason: string;

  @IsOptional()
  @IsNumber()
  estimatedDurationMinutes: number;

  @IsOptional()
  @IsNumber()
  actualDurationMinutes: number;

  @IsOptional()
  @IsBoolean()
  allowAdminAccess: boolean;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  whitelistedIps: string[];

  @IsOptional()
  @IsEnum(DefaultStatus)
  status: DefaultStatus;
}

export class UpdateMaintenanceHistoryDto {
  @IsOptional()
  @IsString()
  message: string;

  @IsOptional()
  @IsDateString()
  startTime: string;

  @IsOptional()
  @IsDateString()
  endTime: string;

  @IsOptional()
  @IsString()
  reason: string;

  @IsOptional()
  @IsNumber()
  estimatedDurationMinutes: number;

  @IsOptional()
  @IsNumber()
  actualDurationMinutes: number;

  @IsOptional()
  @IsBoolean()
  allowAdminAccess: boolean;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  whitelistedIps: string[];

  @IsOptional()
  @IsBoolean()
  isCompleted: boolean;

  @IsOptional()
  @IsEnum(DefaultStatus)
  status: DefaultStatus;
}