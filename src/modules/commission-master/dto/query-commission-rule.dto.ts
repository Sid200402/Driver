/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsArray, IsEnum, IsOptional } from 'class-validator';
import { QueryBaseDto } from '../../../shared/dto/query-base.dto';
import { CommissionType } from '../../../shared/enums/commission.enum';
import { DefaultStatus } from '../../../shared/enums/status.enum';

export class QueryCommissionRuleDto extends QueryBaseDto {
  @ApiPropertyOptional({
    enum: CommissionType,
    isArray: true,
    description: 'Filter by commission type array',
    example: ['PERCENTAGE', 'FIXED']
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (!value) return undefined;
    return Array.isArray(value) ? value : [value];
  })
  @IsArray()
  @IsEnum(CommissionType, { each: true })
  type?: CommissionType[];

  @ApiPropertyOptional({
    enum: DefaultStatus,
    isArray: true,
    description: 'Filter by status array',
    example: ['ACTIVE', 'DEACTIVE']
  })
  @IsOptional()
  @Transform(({ value }) => {
    if (!value) return undefined;
    return Array.isArray(value) ? value : [value];
  })
  @IsArray()
  @IsEnum(DefaultStatus, { each: true })
  status?: DefaultStatus[];
}

