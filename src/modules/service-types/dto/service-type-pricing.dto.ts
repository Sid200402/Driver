/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty } from '@nestjs/swagger';
import { ServiceTypeEnum } from '../../../shared/enums/service-type.enum';
import { ServiceAvailability } from '../../../shared/enums/service-availability.enum';
import { DefaultStatus } from '../../../shared/enums/status.enum';

export class ServiceTypePricingDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  serviceTypeId: string;

  @ApiProperty({ enum: ServiceTypeEnum })
  name: ServiceTypeEnum;

  @ApiProperty()
  description: string;

  @ApiProperty()
  icon: string;

  @ApiProperty({ description: 'Base fare for this service type' })
  baseFare: number;

  @ApiProperty({ description: 'Day start time (e.g., 06:00:00)' })
  dayStartTime: string;

  @ApiProperty({ description: 'Night start time (e.g., 17:00:00)' })
  nightStartTime: string;

  @ApiProperty({ description: 'Multiplier for one-way trips' })
  oneWayMultiplier: number;

  @ApiProperty({ description: 'Multiplier for two-way trips' })
  twoWayMultiplier: number;

  @ApiProperty({ enum: ServiceAvailability })
  availability: ServiceAvailability;

  @ApiProperty({ enum: DefaultStatus })
  status: DefaultStatus;

  @ApiProperty({ description: 'Category details' })
  category: {
    id: string;
    name: string;
    baseFare: number;
  };

  @ApiProperty({ description: 'Vehicle type details' })
  vehicleType: {
    id: string;
    name: string;
    priceMultiplier: number;
  };
}

export class ServiceTypePricingResponseDto {
  @ApiProperty({ type: [ServiceTypePricingDto] })
  data: ServiceTypePricingDto[];

  @ApiProperty()
  count: number;
}
