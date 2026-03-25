/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Column, Entity, JoinColumn, ManyToOne, OneToOne } from 'typeorm';
import { BaseEntity } from '../../../shared/entity/base.entity';
import { State } from '../../state/entities/state.entity';
import { TransmissionType } from '../../transmission-type/entities/transmission-type.entity';
import { VehicleType } from '../../vehicle-types/entities/vehicle-type.entity';
import { Driver } from './driver.entity';

@Entity('driver_licenses')
export class DriverLicense extends BaseEntity {
  @Column({ type: 'varchar', length: 50 })
  drivingLicNo: string;

  @Column({ type: 'int' })
  yearOfReg: number;

  @Column({ type: 'uuid' })
  driverId: string;

  @Column({ type: 'uuid' })
  stateOfAuthorityId: string;

  @Column({ type: 'uuid' })
  transmissionTypeId: string;

  @Column({ type: 'uuid' })
  vehicleTypeId: string;

  @OneToOne(() => Driver, (driver) => driver.license)
  @JoinColumn({ name: 'driverId' })
  driver: Driver;

  @ManyToOne(() => State, (state) => state.driverLicenses)
  @JoinColumn({ name: 'stateOfAuthorityId' })
  stateOfAuthority: State;

  @ManyToOne(() => TransmissionType, (transmissionType) => transmissionType.driverLicenses)
  @JoinColumn({ name: 'transmissionTypeId' })
  transmissionType: TransmissionType;

  @ManyToOne(() => VehicleType, (vehicleType) => vehicleType.driverLicenses)
  @JoinColumn({ name: 'vehicleTypeId' })
  vehicleType: VehicleType;
}
