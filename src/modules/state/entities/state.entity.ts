/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Column, Entity, ManyToOne, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../shared/entity/base.entity';
import { DefaultStatus } from '../../../shared/enums/status.enum';
import { City } from '../../city/entities/city.entity';
import { Country } from '../../country/entities/country.entity';
import { Driver } from '../../drivers/entities/driver.entity';
import { DriverLicense } from '../../drivers/entities/driver-license.entity';

@Entity('states')
export class State extends BaseEntity {
  @Column()
  name: string;

  @Column({ nullable: true })
  code: string;

  @Column({ type: 'enum', enum: DefaultStatus, default: DefaultStatus.PENDING })
  status: DefaultStatus;

  @Column({ type: 'uuid' })
  countryId: string;

  @ManyToOne(() => Country)
  country: Country;

  @OneToMany(() => City, (city) => city.state)
  cities: City[];

  @OneToMany(() => Driver, (driver) => driver.state)
  drivers: Driver[];

  @OneToMany(() => DriverLicense, (driverLicense) => driverLicense.stateOfAuthority)
  driverLicenses: DriverLicense[];
}


