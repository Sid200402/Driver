/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../shared/entity/base.entity';
import { Driver } from './driver.entity';
import { ServiceType } from '../../service-types/entities/service-type.entity';
import { TransmissionType } from '../../transmission-type/entities/transmission-type.entity';
import { VehicleType } from '../../vehicle-types/entities/vehicle-type.entity';

@Entity('driver_services')
export class DriverService extends BaseEntity {
  @Column({ type: 'uuid' })
  driverId: string;

  @Column({ type: 'uuid' })
  serviceTypeId: string;

  @Column({ type: 'uuid' })
  transmissionTypeId: string;

  @Column({ type: 'uuid' })
  vehicleTypeId: string;

  @ManyToOne(() => Driver, (driver) => driver.driverServices, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'driverId' })
  driver: Driver;

  @ManyToOne(() => ServiceType)
  @JoinColumn({ name: 'serviceTypeId' })
  serviceType: ServiceType;

  @ManyToOne(() => TransmissionType)
  @JoinColumn({ name: 'transmissionTypeId' })
  transmissionType: TransmissionType;

  @ManyToOne(() => VehicleType)
  @JoinColumn({ name: 'vehicleTypeId' })
  vehicleType: VehicleType;
}
