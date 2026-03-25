/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Column, Entity, JoinColumn, ManyToOne, OneToMany, OneToOne } from 'typeorm';
import { BaseEntity } from '../../../shared/entity/base.entity';
import { DriverActiveStatus } from '../../../shared/enums/driver-active-status.enum';
import { Gender } from '../../../shared/enums/gender.enum';
import { Account } from '../../account/entities/account.entity';
import { City } from '../../city/entities/city.entity';
import { State } from '../../state/entities/state.entity';
import { Pincode } from '../../pincode/entities/pincode.entity';

import { DriverDocument } from './driver-document.entity';
import { DriverLicense } from './driver-license.entity';
import { DriverService } from './driver-service.entity';
import { Ride } from '../../rides/entities/ride.entity';
import { ApplicationMonitoring } from '../../application-monitoring/entities/application-monitoring.entity';

@Entity('drivers')
export class Driver extends BaseEntity {
  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ type: 'text', nullable: true })
  address: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  selfieUrl: string;

  @Column({ type: 'date', nullable: true })
  dateOfBirth: Date;

  @Column({ type: 'enum', enum: Gender, nullable: true })
  gender: Gender;

  @Column({ type: 'varchar', length: 50, nullable: true })
  authorizationCategory: string;



  @Column({
    type: 'enum',
    enum: DriverActiveStatus,
    default: DriverActiveStatus.OFFLINE,
  })
  activeStatus: DriverActiveStatus;

  @Column({ type: 'boolean', default: false })
  isVerified: boolean;

  @Column({ type: 'boolean', default: false })
  termsAccepted: boolean;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  rating: number;

  @Column({ type: 'int', default: 0 })
  totalRides: number;

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  totalIncome: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  totalHours: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  totalDistance: number;

  @Column({ type: 'uuid' })
  accountId: string;

  @Column({ type: 'uuid', nullable: true })
  stateId: string | null;

  @Column({ type: 'uuid', nullable: true })
  cityId: string | null;

  @Column({ type: 'uuid', nullable: true })
  pincodeId: string | null;

  @Column({ type: 'uuid', nullable: true })
  currentZoneId: string | null;

  @OneToOne(() => Account, (account) => account.driver)
  @JoinColumn({ name: 'accountId' })
  account: Account;

  @ManyToOne(() => State)
  @JoinColumn({ name: 'stateId' })
  state: State;

  @ManyToOne(() => City)
  @JoinColumn({ name: 'cityId' })
  city: City;

  @ManyToOne(() => Pincode)
  @JoinColumn({ name: 'pincodeId' })
  pincode: Pincode;

  @OneToMany(() => DriverDocument, (document) => document.driver)
  documents: DriverDocument[];

  @OneToOne(() => DriverLicense, (license) => license.driver)
  license: DriverLicense;

  @OneToMany(() => Ride, (ride) => ride.driverAccount)
  rides: Ride[];

  @OneToMany(() => ApplicationMonitoring, (application) => application.driver)
  applications: ApplicationMonitoring[];

  @OneToMany(() => DriverService, (driverService) => driverService.driver)
  driverServices: DriverService[];
}


