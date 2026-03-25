/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty } from '@nestjs/swagger';
import { BaseResponseDto } from '../../../shared/dto/base-response.dto';
import { DefaultStatus } from '../../../shared/enums/status.enum';

export class EmergencyConfigResponseDto extends BaseResponseDto {
  @ApiProperty()
  message: string;

  @ApiProperty()
  timeFrom: string;

  @ApiProperty()
  timeTo: string;

  @ApiProperty()
  contactEmail: string;

  @ApiProperty()
  isEnabled: boolean;

  @ApiProperty({ enum: DefaultStatus })
  status: DefaultStatus;
}


