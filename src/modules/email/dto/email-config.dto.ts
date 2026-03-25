/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { IsBoolean, IsEmail, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';

export class UpdateEmailConfigDto {
  @IsString({ message: 'SMTP host must be a string' })
  @IsOptional()
  smtpHost: string;

  @IsNumber({}, { message: 'SMTP port must be a number' })
  @Min(1, { message: 'SMTP port must be at least 1' })
  @Max(65535, { message: 'SMTP port must not exceed 65535' })
  @IsOptional()
  smtpPort: number;

  @IsString({ message: 'SMTP username must be a string' })
  @IsOptional()
  smtpUsername: string;

  @IsString({ message: 'SMTP password must be a string' })
  @IsOptional()
  smtpPassword: string;

  @IsString({ message: 'From name must be a string' })
  @IsOptional()
  fromName: string;

  @IsEmail({}, { message: 'From email must be a valid email' })
  @IsOptional()
  fromEmail: string;

  @IsBoolean({ message: 'Use SSL must be a boolean' })
  @IsOptional()
  useSSL: boolean;
}

export class SendTestEmailDto {
  @IsEmail({}, { message: 'Test email must be a valid email' })
  testEmail: string;
}

