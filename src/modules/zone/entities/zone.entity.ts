/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Entity, Column, OneToMany, ManyToOne, JoinColumn } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { BaseEntity } from '../../../shared/entity/base.entity';
import { DefaultStatus } from '../../../shared/enums/status.enum';
import { SurgePricing } from '../../surge-pricing/entities/surge-pricing.entity';
import { Ride } from '../../rides/entities/ride.entity';
import { City } from '../../city/entities/city.entity';
import { OperatingHours } from '../../operating-hours/entities/operating-hours.entity';

@Entity('zones')
export class Zone extends BaseEntity {

  @ApiProperty({ description: 'Zone name' })
  @Column({ type: 'varchar', length: 255 })
  name: string;

  @ApiProperty({ description: 'Zone code (e.g., DT01, SB02)' })
  @Column({ type: 'varchar', length: 50, unique: true })
  code: string;

  @ApiProperty({ description: 'City ID' })
  @Column({ type: 'uuid' })
  cityId: string;

  @ApiProperty({ description: 'Zone center latitude (required for circular zones)' })
  @Column({ type: 'decimal', precision: 10, scale: 8, nullable: true })
  latitude: number;

  @ApiProperty({ description: 'Zone center longitude (required for circular zones)' })
  @Column({ type: 'decimal', precision: 11, scale: 8, nullable: true })
  longitude: number;

  @ApiProperty({ description: 'Zone radius in kilometers (required for circular zones)' })
  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  radius: number;

  @ApiProperty({ description: 'Base price for this zone' })
  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  basePrice: number;

  @ApiProperty({ description: 'Zone boundaries as text coordinates (optional for polygon zones)' })
  @Column({ type: 'text', nullable: true })
  boundaries: string;

  @ApiProperty({ description: 'Is intercity service allowed in this zone' })
  @Column({ type: 'boolean', default: true })
  intercityAllowed: boolean;

  @ApiProperty({ description: 'Is surge pricing enabled for this zone' })
  @Column({ type: 'boolean', default: true })
  surgeEnabled: boolean;

  @ApiProperty({ description: 'Zone status' })
  @Column({ type: 'enum', enum: DefaultStatus, default: DefaultStatus.ACTIVE })
  status: DefaultStatus;

  @ApiProperty({ description: 'Zone priority for driver matching' })
  @Column({ type: 'int', default: 1 })
  priority: number;

  @ManyToOne(() => City, city => city.zones)
  @JoinColumn({ name: 'cityId' })
  city: City;

  @OneToMany(() => SurgePricing, surgePricing => surgePricing.zone)
  surgePricings: SurgePricing[];

  @OneToMany(() => Ride, ride => ride.pickupZone)
  pickupRides: Ride[];

  @OneToMany(() => Ride, ride => ride.dropoffZone)
  dropoffRides: Ride[];

  @OneToMany(() => OperatingHours, operatingHours => operatingHours.zone)
  operatingHours: OperatingHours[];
}

