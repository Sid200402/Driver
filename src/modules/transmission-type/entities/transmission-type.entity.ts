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

@Entity('transmission_types')
export class TransmissionType extends BaseEntity {
  @Column({ unique: true })
  transmissionId: string;

  @Column()
  type: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'enum', enum: DefaultStatus, default: DefaultStatus.ACTIVE })
  status: DefaultStatus;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0, nullable: true })
  fare: number;

  @OneToMany(() => DriverLicense, driverLicense => driverLicense.transmissionType)
  driverLicenses: DriverLicense[];
}
