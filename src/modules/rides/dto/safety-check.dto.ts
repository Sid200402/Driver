/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 */

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNotEmpty, IsUUID, IsArray, IsOptional } from 'class-validator';

export class SendSafetyCheckDto {
  @ApiProperty({ description: 'Ride ID' })
  @IsUUID()
  @IsNotEmpty()
  rideId: string;

  @ApiProperty({ description: 'Safety check message', example: 'Are you safe?' })
  @IsString()
  @IsNotEmpty()
  message: string;

  @ApiPropertyOptional({ 
    description: 'Quick reply options for user', 
    example: ['Yes, I am safe', 'No, I need help', 'Call me'],
    type: [String]
  })
  @IsArray()
  @IsOptional()
  options?: string[];
}

export class ReplySafetyCheckDto {
  @ApiProperty({ description: 'Reply message (selected option or custom text)', example: 'Yes, I am safe' })
  @IsString()
  @IsNotEmpty()
  reply: string;

  @ApiPropertyOptional({ description: 'Whether reply is custom text or selected option', example: false })
  @IsOptional()
  isCustom?: boolean;
}
