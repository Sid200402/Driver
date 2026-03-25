/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Column, Entity, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../shared/entity/base.entity';
import { DefaultStatus } from '../../../shared/enums/status.enum';
import { ServiceAvailability } from '../../../shared/enums/service-availability.enum';
import { ServiceTypeEnum } from '../../../shared/enums/service-type.enum';
import { ServiceTypeCity } from './service-type-city.entity';
import { CommissionRule } from '../../commission-master/entities/commission-rule.entity';
import { ServiceTypeVehicle } from './service-type-vehicle.entity';


@Entity('service_types')
export class ServiceType extends BaseEntity {
  @Column({ unique: true, nullable: true })
  serviceTypeId: string;

  @Column({ type: 'varchar', length: 100, unique: true, nullable: true })
  name: string; 

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ nullable: true })
  icon: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0, nullable: true })
  baseFare: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  perHourNightPrice: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  cancellationFee: number;

  @Column({ type: 'boolean', default: false })
  regionalPricingEnabled: boolean;

  @Column({ type: 'time', nullable: true })
  dayStartTime: string;

  @Column({ type: 'time', nullable: true })
  nightStartTime: string;

  @Column({ type: 'decimal', precision: 3, scale: 2, default: 1.0 })
  oneWayMultiplier: number;

  @Column({ type: 'decimal', precision: 3, scale: 2, default: 1.8 })
  twoWayMultiplier: number;

  @Column({ type: 'boolean', default: false })
  isRideType: boolean;

  @Column({ type: 'boolean', default: false })
  isHour: boolean;

  @Column({ type: 'boolean', default: false })
  isDay: boolean;

  @Column({ type: 'enum', enum: ServiceAvailability, default: ServiceAvailability.ALL_REGIONS })
  availability: ServiceAvailability;

  @Column({ type: 'enum', enum: DefaultStatus, default: DefaultStatus.ACTIVE })
  status: DefaultStatus;

  @OneToMany(() => ServiceTypeCity, serviceTypeCity => serviceTypeCity.serviceType)
  serviceTypeCities: ServiceTypeCity[];

  @OneToMany(() => CommissionRule, commissionRule => commissionRule.serviceType)
  commissionRules: CommissionRule[];

  @OneToMany(() => ServiceTypeVehicle, serviceTypeVehicle => serviceTypeVehicle.serviceType)
  serviceTypeVehicles: ServiceTypeVehicle[];

}

