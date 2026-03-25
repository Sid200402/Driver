/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class AdminLoginStep1Dto {
  @ApiProperty({ description: 'Admin email or login ID', example: 'admin@hellodriver.com' })
  @IsString()
  @IsNotEmpty()
  loginId: string;

  @ApiProperty({ description: 'Admin password', example: 'admin123' })
  @IsString()
  @IsNotEmpty()
  password: string;
}

export class AdminLoginStep2Dto {
  @ApiProperty({ description: 'Admin email or login ID', example: 'admin@hellodriver.com' })
  @IsString()
  @IsNotEmpty()
  loginId: string;

  @ApiProperty({ description: 'OTP code sent to email', example: '123456' })
  @IsString()
  @IsNotEmpty()
  otp: string;
}

