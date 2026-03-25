/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Column, Entity, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../shared/entity/base.entity';
import { DefaultStatus } from '../../../shared/enums/status.enum';
import { DriverLicense } from '../../drivers/entities/driver-license.entity';
import { VehicleTypeTransmission } from './vehicle-type-transmission.entity';

@Entity('vehicle_types')
export class VehicleType extends BaseEntity {
  @Column({ unique: true })
  name: string;

  @Column({ type: 'text', nullable: true })
  icon: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 1.8, nullable: true })
  fare: number;

  @Column({ type: 'int' })
  minSeats: number;

  @Column({ type: 'int' })
  maxSeats: number;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'enum', enum: DefaultStatus, default: DefaultStatus.ACTIVE })
  status: DefaultStatus;

  @OneToMany(() => DriverLicense, driverLicense => driverLicense.vehicleType)
  driverLicenses: DriverLicense[];

  @OneToMany(() => VehicleTypeTransmission, vtt => vtt.vehicleType)
  transmissions: VehicleTypeTransmission[];
}

