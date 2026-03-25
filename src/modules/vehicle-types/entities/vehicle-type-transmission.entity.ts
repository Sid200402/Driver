/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/entity/base.entity';
import { VehicleType } from './vehicle-type.entity';
import { TransmissionType } from '../../transmission-type/entities/transmission-type.entity';

@Entity('vehicle_type_transmissions')
export class VehicleTypeTransmission extends BaseEntity {
  @Column()
  vehicleTypeId: string;

  @Column()
  transmissionTypeId: string;

  @ManyToOne(() => VehicleType)
  @JoinColumn({ name: 'vehicleTypeId' })
  vehicleType: VehicleType;

  @ManyToOne(() => TransmissionType)
  @JoinColumn({ name: 'transmissionTypeId' })
  transmissionType: TransmissionType;
}
