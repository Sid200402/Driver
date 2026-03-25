/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { ServiceTypeEnum } from '../../../shared/enums/service-type.enum';
import { ServiceAvailability } from '../../../shared/enums/service-availability.enum';
import { DefaultStatus } from '../../../shared/enums/status.enum';

class VehicleTypeDto {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  name: string;

  @ApiProperty()
  @Expose()
  icon: string;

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

export class ServiceTypeDetailResponseDto {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  serviceTypeId: string;

  @ApiProperty({ enum: ServiceTypeEnum })
  @Expose()
  name: ServiceTypeEnum;

  @ApiProperty()
  @Expose()
  description: string;

  @ApiProperty()
  @Expose()
  icon: string;

  @ApiProperty()
  @Expose()
  baseFare: number;

  @ApiProperty()
  @Expose()
  cancellationFee: number;

  @ApiProperty()
  @Expose()
  regionalPricingEnabled: boolean;

  @ApiProperty()
  @Expose()
  oneWayMultiplier: number;

  @ApiProperty()
  @Expose()
  twoWayMultiplier: number;

  @ApiProperty({ enum: ServiceAvailability })
  @Expose()
  availability: ServiceAvailability;

  @ApiProperty({ enum: DefaultStatus })
  @Expose()
  status: DefaultStatus;

  @ApiProperty()
  @Expose()
  createdAt: Date;

  @ApiProperty()
  @Expose()
  updatedAt: Date;
}

export class VehicleTypesListResponseDto {
  @ApiProperty({ type: [Object] })
  @Expose()
  data: Array<{
    serviceTypeId: string;
    serviceTypeName: string;
    vehicleTypeId: string;
    vehicleTypeName: string;
    icon: string;
    minSeats: number;
    maxSeats: number;
    description: string;
    estimatedTime: number;
    fare: number;
  }>;
}

export class ServiceTypeStatsResponseDto {
  @ApiProperty()
  @Expose()
  totalServices: number;

  @ApiProperty()
  @Expose()
  activeServices: number;

  @ApiProperty()
  @Expose()
  avgBaseFare: number;
}
