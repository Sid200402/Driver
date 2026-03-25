/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsUUID } from 'class-validator';

export class QueryDriverCommissionDto {
  @ApiPropertyOptional({ description: 'Filter by service type ID' })
  @IsOptional()
  @IsUUID()
  serviceTypeId?: string;
}
