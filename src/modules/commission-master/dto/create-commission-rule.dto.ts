/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';
import { BaseDto } from '../../../shared/dto/base.dto';
import { CommissionType } from '../../../shared/enums/commission.enum';
import { DefaultStatus } from '../../../shared/enums/status.enum';

export class CreateCommissionRuleDto extends BaseDto {
  @ApiProperty({ description: 'Service type ID' })
  @IsString()
  serviceTypeId: string;

  @ApiProperty({ enum: CommissionType, description: 'Commission type (PERCENTAGE or FIXED)' })
  @IsEnum(CommissionType)
  type: CommissionType;

  @ApiProperty({ description: 'Commission value (percentage or fixed amount)', minimum: 0, maximum: 100 })
  @IsNumber()
  @Min(0)
  @Max(100)
  value: number;

  @ApiPropertyOptional({ enum: DefaultStatus, default: DefaultStatus.ACTIVE })
  @IsOptional()
  @IsEnum(DefaultStatus)
  status: DefaultStatus = DefaultStatus.ACTIVE;
}

