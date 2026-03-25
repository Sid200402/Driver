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

export class PincodeResponseDto extends BaseResponseDto {
  @ApiProperty()
  @Expose()
  pincode: string;

  @ApiProperty()
  @Expose()
  cityId: string;

  @ApiProperty()
  @Expose()
  cityName: string;

  @ApiProperty()
  @Expose()
  stateId: string;

  @ApiProperty()
  @Expose()
  stateName: string;

  @ApiProperty()
  @Expose()
  countryId: string;

  @ApiProperty()
  @Expose()
  countryName: string;

  @ApiProperty({ enum: DefaultStatus })
  @Expose()
  status: DefaultStatus;
}

export class PincodeListResponseDto extends PaginatedResponseDto<PincodeResponseDto> {
  @ApiProperty({ type: [PincodeResponseDto] })
  @Expose()
  declare data: PincodeResponseDto[];
}
