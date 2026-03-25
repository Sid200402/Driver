/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Ride } from '../../modules/rides/entities/ride.entity';
import { ServiceType } from '../../modules/service-types/entities/service-type.entity';

@Injectable()
export class IdGeneratorUtil {
  constructor(
    @InjectRepository(Ride)
    private readonly rideRepository: Repository<Ride>,
    @InjectRepository(ServiceType)
    private readonly serviceTypeRepository: Repository<ServiceType>,
  ) {}

  async generateRideId(): Promise<string> {
    const lastRide = await this.rideRepository
      .createQueryBuilder('ride')
      .where('ride.rideId IS NOT NULL')
      .orderBy('ride.rideId', 'DESC')
      .getOne();

    let nextNumber = 1;
    if (lastRide?.rideId) {
      const lastNumber = parseInt(lastRide.rideId.replace('RIDE', ''));
      nextNumber = lastNumber + 1;
    }

    return `RIDE${nextNumber.toString().padStart(4, '0')}`;
  }

  async generateServiceTypeId(): Promise<string> {
    const lastServiceType = await this.serviceTypeRepository
      .createQueryBuilder('serviceType')
      .where('serviceType.serviceTypeId IS NOT NULL')
      .orderBy('serviceType.serviceTypeId', 'DESC')
      .getOne();

    let nextNumber = 1;
    if (lastServiceType?.serviceTypeId) {
      const lastNumber = parseInt(lastServiceType.serviceTypeId.replace('SERV', ''));
      nextNumber = lastNumber + 1;
    }

    return `SERV${nextNumber.toString().padStart(5, '0')}`;
  }
}

