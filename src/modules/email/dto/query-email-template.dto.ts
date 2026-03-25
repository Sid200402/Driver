/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { IsEnum, IsOptional } from 'class-validator';
import { Transform } from 'class-transformer';
import { EmailTemplateCategory, EmailTemplateType } from '../../../shared/enums/email.enum';
import { DefaultStatus } from '../../../shared/enums/status.enum';
import { QueryBaseDto } from '../../../shared/dto/query-base.dto';

export class QueryEmailTemplateDto extends QueryBaseDto {
  @IsEnum(EmailTemplateType, { message: 'Type must be a valid email template type' })
  @IsOptional()
  type: EmailTemplateType;

  @IsEnum(EmailTemplateCategory, { message: 'Category must be a valid email template category' })
  @IsOptional()
  category: EmailTemplateCategory;

  @IsEnum(DefaultStatus, { message: 'Status must be a valid status' })
  @IsOptional()
  status: DefaultStatus;

  @IsOptional()
  sortBy: string;

  @IsOptional()
  sortOrder: 'ASC' | 'DESC';
}

