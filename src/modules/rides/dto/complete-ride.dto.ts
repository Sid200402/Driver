/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { IsBoolean, IsNotEmpty } from 'class-validator';

export class CompleteRideDto {
  @IsBoolean()
  @IsNotEmpty()
  keyChecked: boolean;

  @IsBoolean()
  @IsNotEmpty()
  parseChecked: boolean;

  @IsBoolean()
  @IsNotEmpty()
  parkedChecked: boolean;
  
  @IsBoolean()
  @IsNotEmpty()
  phoneChecked: boolean;

  @IsBoolean()
  @IsNotEmpty()
  etcChecked: boolean;

}
