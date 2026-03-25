/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Column, Entity, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/entity/base.entity';
import { DefaultStatus } from '../../../shared/enums/status.enum';
import { Timezone } from '../../../shared/enums/timezone.enum';
import { Country } from '../../country/entities/country.entity';
import { State } from '../../state/entities/state.entity';
import { Driver } from '../../drivers/entities/driver.entity';
import { Zone } from '../../zone/entities/zone.entity';
import { ServiceTypeCity } from '../../service-types/entities/service-type-city.entity';
import { OperatingHours } from '../../operating-hours/entities/operating-hours.entity';
import { Pincode } from '../../pincode/entities/pincode.entity';


@Entity('cities')
export class City extends BaseEntity {
  @Column()
  name: string;

  @Column({ nullable: true })
  code: string;

  @Column({ type: 'enum', enum: Timezone, nullable: true })
  timezone: Timezone;

  @Column({ type: 'decimal', precision: 10, scale: 8, nullable: true })
  latitude: number;

  @Column({ type: 'decimal', precision: 11, scale: 8, nullable: true })
  longitude: number;

  @Column({ type: 'enum', enum: DefaultStatus, default: DefaultStatus.PENDING })
  status: DefaultStatus;

  @Column({ type: 'uuid' })
  countryId: string;

  @Column({ type: 'uuid' })
  stateId: string;

  @ManyToOne(() => Country)
  country: Country;

  @ManyToOne(() => State)
  state: State;

  @OneToMany(() => Driver, (driver) => driver.city)
  drivers: Driver[];

  @OneToMany(() => Zone, zone => zone.city)
  zones: Zone[];

  @OneToMany(() => ServiceTypeCity, serviceTypeCity => serviceTypeCity.city)
  serviceTypeCities: ServiceTypeCity[];

  @OneToMany(() => OperatingHours, operatingHours => operatingHours.city)
  operatingHours: OperatingHours[];

  @OneToMany(() => Pincode, pincode => pincode.city)
  pincodes: Pincode[];
}
