/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../shared/entity/base.entity';
import { DefaultStatus } from '../../../shared/enums/status.enum';
import { City } from '../../city/entities/city.entity';

@Entity('pincodes')
export class Pincode extends BaseEntity {
  @Column({ unique: true, length: 10 })
  pincode: string;

  @Column({ type: 'uuid' })
  cityId: string;

  @Column({ type: 'enum', enum: DefaultStatus, default: DefaultStatus.ACTIVE })
  status: DefaultStatus;

  @ManyToOne(() => City, (city) => city.pincodes)
  @JoinColumn({ name: 'cityId' })
  city: City;
}
