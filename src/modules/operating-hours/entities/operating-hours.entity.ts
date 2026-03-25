/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/entity/base.entity';
import { DayOfWeek } from '../../../shared/enums/day-of-week.enum';
import { City } from '../../city/entities/city.entity';
import { Zone } from '../../zone/entities/zone.entity';

@Entity('operating_hours')
export class OperatingHours extends BaseEntity {
  @Column({ type: 'uuid', nullable: true })
  cityId: string;

  @Column({ type: 'uuid', nullable: true })
  zoneId: string;

  @Column({ type: 'enum', enum: DayOfWeek })
  dayOfWeek: DayOfWeek;

  @Column({ type: 'time' })
  startTime: string;

  @Column({ type: 'time' })
  endTime: string;

  @Column({ type: 'boolean', default: false })
  is24x7: boolean;

  @ManyToOne(() => City, city => city.operatingHours, { nullable: true })
  @JoinColumn({ name: 'cityId' })
  city: City;

  @ManyToOne(() => Zone, zone => zone.operatingHours, { nullable: true })
  @JoinColumn({ name: 'zoneId' })
  zone: Zone;
}
