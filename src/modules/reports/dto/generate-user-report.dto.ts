/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { IsOptional, IsArray, IsBoolean, IsDateString, IsEnum } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { UserRoles } from '../../../shared/enums/accouts.enum';

export class GenerateUserReportDto {
  @ApiPropertyOptional({ description: 'Start date for the report' })
  @IsOptional()
  @IsDateString()
  startDate?: string;

  @ApiPropertyOptional({ description: 'End date for the report' })
  @IsOptional()
  @IsDateString()
  endDate?: string;

  @ApiPropertyOptional({ 
    description: 'User roles to include in report',
    enum: UserRoles,
    isArray: true
  })
  @IsOptional()
  @IsArray()
  @IsEnum(UserRoles, { each: true })
  userRole?: UserRoles[];

  @ApiPropertyOptional({ description: 'Filter by registration date range' })
  @IsOptional()
  @IsBoolean()
  registrationDateRange?: boolean;

  @ApiPropertyOptional({ description: 'Include only active users' })
  @IsOptional()
  @IsBoolean()
  activeUsersOnly?: boolean;

  @ApiPropertyOptional({ 
    description: 'Export format',
    enum: ['excel', 'pdf'],
    default: 'excel'
  })
  @IsOptional()
  @IsEnum(['excel', 'pdf'])
  format?: 'excel' | 'pdf' = 'excel';
}