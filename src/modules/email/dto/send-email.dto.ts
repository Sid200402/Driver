/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { IsArray, IsEmail, IsOptional, IsString } from 'class-validator';

export class SendEmailDto {
  @IsEmail({}, { each: true, message: 'Each recipient must be a valid email' })
  @IsArray({ message: 'Recipients must be an array' })
  to: string[];

  @IsString({ message: 'Subject must be a string' })
  subject: string;

  @IsString({ message: 'Text content must be a string' })
  @IsOptional()
  text: string;

  @IsString({ message: 'HTML content must be a string' })
  @IsOptional()
  html: string;
}

