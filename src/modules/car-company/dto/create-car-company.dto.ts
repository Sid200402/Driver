/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { IsString, IsOptional, IsEnum } from 'class-validator';
import { DefaultStatus } from '../../../shared/enums/status.enum';

export class CreateCarCompanyDto {
  @IsString()
  name: string;

  @IsString()
  @IsOptional()
  logo: string;

  @IsString()
  @IsOptional()
  description: string;

  @IsEnum(DefaultStatus)
  @IsOptional()
  status: DefaultStatus;
}
