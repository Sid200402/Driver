/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsOptional, IsEnum } from 'class-validator';
import { UserRoles } from '../../../shared/enums/accouts.enum';

export class CheckEmailDto {
  @ApiProperty({
    description: 'Email address to check',
    example: 'user@example.com'
  })
  @IsEmail({}, { message: 'Please provide a valid email address' })
  @IsNotEmpty({ message: 'Email is required' })
  email: string;

  @ApiProperty({
    description: 'Role to check email for (optional - checks all roles if not provided)',
    enum: UserRoles,
    required: false,
    example: UserRoles.USER
  })
  @IsOptional()
  @IsEnum(UserRoles, { message: 'Invalid role provided' })
  role?: UserRoles;
}