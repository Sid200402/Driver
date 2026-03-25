/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Column, Entity, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../shared/entity/base.entity';
import { ServiceType } from './service-type.entity';
import { City } from '../../city/entities/city.entity';

@Entity('service_type_cities')
export class ServiceTypeCity extends BaseEntity {
  @Column()
  serviceTypeId: string;

  @Column()
  cityId: string;

  @ManyToOne(() => ServiceType, serviceType => serviceType.serviceTypeCities)
  serviceType: ServiceType;

  @ManyToOne(() => City, city => city.serviceTypeCities)
  city: City;
}
