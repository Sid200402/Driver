/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { IsArray, IsEnum, IsOptional, IsString } from 'class-validator';
import { EmailTemplateCategory, EmailTemplateType } from '../../../shared/enums/email.enum';

export class CreateEmailTemplateDto {
  @IsEnum(EmailTemplateType, { message: 'Type must be a valid email template type' })
  type: EmailTemplateType;

  @IsEnum(EmailTemplateCategory, { message: 'Category must be a valid email template category' })
  category: EmailTemplateCategory;

  @IsString({ message: 'Name must be a string' })
  name: string;

  @IsString({ message: 'Subject must be a string' })
  subject: string;

  @IsString({ message: 'HTML body must be a string' })
  htmlBody: string;

  @IsString({ message: 'Text body must be a string' })
  @IsOptional()
  textBody: string;

  @IsString({ message: 'Variable 1 must be a string' })
  @IsOptional()
  variable1: string;

  @IsString({ message: 'Variable 2 must be a string' })
  @IsOptional()
  variable2: string;

  @IsString({ message: 'Variable 3 must be a string' })
  @IsOptional()
  variable3: string;
}

export class UpdateEmailTemplateDto {
  @IsString({ message: 'Name must be a string' })
  @IsOptional()
  name: string;

  @IsString({ message: 'Subject must be a string' })
  @IsOptional()
  subject: string;

  @IsString({ message: 'HTML body must be a string' })
  @IsOptional()
  htmlBody: string;

  @IsString({ message: 'Text body must be a string' })
  @IsOptional()
  textBody: string;

  @IsString({ message: 'Variable 1 must be a string' })
  @IsOptional()
  variable1: string;

  @IsString({ message: 'Variable 2 must be a string' })
  @IsOptional()
  variable2: string;

  @IsString({ message: 'Variable 3 must be a string' })
  @IsOptional()
  variable3: string;
}

