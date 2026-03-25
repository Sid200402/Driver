/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';
import { BaseResponseDto, PaginatedResponseDto } from '../../../shared/dto/base-response.dto';
import { DefaultStatus } from '../../../shared/enums/status.enum';

export class VehicleTypeResponseDto extends BaseResponseDto {
  @ApiProperty()
  @Expose()
  name: string;

  @ApiProperty()
  @Expose()
  icon: string;

  @ApiProperty()
  @Expose()
  fare: number;

  @ApiProperty()
  @Expose()
  minSeats: number;

  @ApiProperty()
  @Expose()
  maxSeats: number;

  @ApiProperty()
  @Expose()
  description: string;

  @ApiProperty({ enum: DefaultStatus })
  @Expose()
  status: DefaultStatus;
}

export class VehicleTypeListResponseDto extends PaginatedResponseDto<VehicleTypeResponseDto> {
  @ApiProperty({ type: [VehicleTypeResponseDto] })
  @Expose()
  declare data: VehicleTypeResponseDto[];
}

