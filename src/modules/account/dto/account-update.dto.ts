/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsEnum, IsOptional, IsString } from 'class-validator';
import { UserStatus } from '../../../shared/enums/status.enum';

export class UpdateAccountDto {
  @ApiPropertyOptional({ description: 'Email address' })
  @IsOptional()
  @IsEmail()
  email: string;

  @ApiPropertyOptional({ description: 'Login ID' })
  @IsOptional()
  @IsString()
  loginId: string;

  @ApiPropertyOptional({ enum: UserStatus, description: 'Account status' })
  @IsOptional()
  @IsEnum(UserStatus)
  status: UserStatus;

  updatedBy: string;
}

export class UpdateAccountByUserDto {
  @ApiPropertyOptional({ description: 'Email address' })
  @IsOptional()
  @IsEmail()
  email: string;

  @ApiPropertyOptional({ description: 'Login ID' })
  @IsOptional()
  @IsString()
  loginId: string;

  updatedBy: string;
}

export class UpdateAccountStatusDto {
  @ApiPropertyOptional({ enum: UserStatus, description: 'Account status' })
  @IsEnum(UserStatus)
  status: UserStatus;

  updatedBy: string;
}

