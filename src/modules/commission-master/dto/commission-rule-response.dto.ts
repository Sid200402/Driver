/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';
import {
  BaseResponseDto,
  PaginatedResponseDto,
} from '../../../shared/dto/base-response.dto';
import { CommissionType } from '../../../shared/enums/commission.enum';
import { DefaultStatus } from '../../../shared/enums/status.enum';

export class CommissionRuleResponseDto extends BaseResponseDto {
  @ApiProperty()
  @Expose()
  commissionId: string;

  @ApiProperty({ enum: CommissionType })
  @Expose()
  type: CommissionType;

  @ApiProperty()
  @Expose()
  value: number;

  @ApiProperty({ enum: DefaultStatus })
  @Expose()
  status: DefaultStatus;

  @ApiProperty()
  @Expose()
  serviceType: {
    id: string;
    name: string;
    code: string;
  };
}

export class CommissionRuleListResponseDto extends PaginatedResponseDto<CommissionRuleResponseDto> {
  @ApiProperty({ type: [CommissionRuleResponseDto] })
  @Expose()
  declare data: CommissionRuleResponseDto[];
}

