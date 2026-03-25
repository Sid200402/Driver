/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { IsNotEmpty, IsString, IsUUID, Length } from 'class-validator';

export class CreatePincodeDto {
  @IsNotEmpty()
  @IsString()
  @Length(1, 10)
  pincode: string;

  @IsNotEmpty()
  @IsUUID()
  cityId: string;
}
