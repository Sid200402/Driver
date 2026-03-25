/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { BaseResponseDto } from '../../../shared/dto/base-response.dto';
import { DefaultStatus } from '../../../shared/enums/status.enum';
import { ServiceAvailability } from '../../../shared/enums/service-availability.enum';
import { VehicleTypeResponseDto } from '../../vehicle-types/dto/vehicle-type-response.dto';

export class ServiceTypeResponseDto extends BaseResponseDto {
  @ApiProperty()
  @Expose()
  serviceTypeId: string;

  @ApiProperty()
  @Expose()
  name: string;

  @ApiProperty()
  @Expose()
  description: string;

  @ApiProperty()
  @Expose()
  icon: string;

  @ApiProperty()
  @Expose()
  baseFare: number;

  @ApiProperty({ required: false })
  @Expose()
  perHourNightPrice?: number;

  @ApiProperty()
  @Expose()
  cancellationFee: number;

  @ApiProperty({ enum: ServiceAvailability })
  @Expose()
  availability: ServiceAvailability;

  @ApiProperty({ enum: DefaultStatus })
  @Expose()
  status: DefaultStatus;

  @ApiProperty({ type: VehicleTypeResponseDto })
  @Expose()
  @Type(() => VehicleTypeResponseDto)
  vehicleType: VehicleTypeResponseDto;
}

