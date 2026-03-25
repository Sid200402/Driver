/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { IsArray, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AddDriverServiceDto {
  @ApiProperty({ type: [String], description: 'Array of service type IDs' })
  @IsArray()
  @IsUUID('4', { each: true })
  serviceTypeIds: string[];

  @ApiProperty({ type: [String], description: 'Array of transmission type IDs' })
  @IsArray()
  @IsUUID('4', { each: true })
  transmissionTypeIds: string[];

  @ApiProperty({ type: [String], description: 'Array of vehicle type IDs' })
  @IsArray()
  @IsUUID('4', { each: true })
  vehicleTypeIds: string[];
}
