/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsArray, IsUUID } from 'class-validator';
import { UserSegmentType } from '../../../shared/enums/promo-code.enum';

export class AssignPromoCodeDto {
  @ApiProperty({ enum: UserSegmentType, required: false, description: 'Assign to all users in this segment' })
  @IsOptional()
  @IsEnum(UserSegmentType)
  userSegment?: UserSegmentType;

  @ApiProperty({ type: [String], required: false, description: 'Assign to specific user IDs' })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  userIds?: string[];
}
