/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/entity/base.entity';
import { ServiceType } from './service-type.entity';
import { VehicleType } from '../../vehicle-types/entities/vehicle-type.entity';

@Entity('service_type_vehicles')
export class ServiceTypeVehicle extends BaseEntity {
  @Column()
  serviceTypeId: string;

  @Column()
  vehicleTypeId: string;

  @ManyToOne(() => ServiceType, serviceType => serviceType.serviceTypeVehicles)
  @JoinColumn({ name: 'serviceTypeId' })
  serviceType: ServiceType;

  @ManyToOne(() => VehicleType)
  @JoinColumn({ name: 'vehicleTypeId' })
  vehicleType: VehicleType;
}
