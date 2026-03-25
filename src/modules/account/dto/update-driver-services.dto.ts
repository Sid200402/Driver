/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsUUID } from 'class-validator';

export class UpdateDriverServicesDto {
  @ApiProperty({ 
    description: 'Array of service type UUIDs',
    type: [String],
    example: ['uuid1', 'uuid2']
  })
  @IsArray()
  @IsUUID('4', { each: true })
  serviceTypeIds: string[];

  @ApiProperty({ 
    description: 'Array of transmission type UUIDs',
    type: [String],
    example: ['uuid1', 'uuid2']
  })
  @IsArray()
  @IsUUID('4', { each: true })
  transmissionTypeIds: string[];

  @ApiProperty({ 
    description: 'Array of vehicle type UUIDs',
    type: [String],
    example: ['uuid1', 'uuid2']
  })
  @IsArray()
  @IsUUID('4', { each: true })
  vehicleTypeIds: string[];
}
