/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../shared/entity/base.entity';
import { Currency } from '../../../shared/enums/currency.enum';
import { DateFormat, TimeFormat, WeekStartDay, DistanceUnit, TemperatureUnit } from '../../../shared/enums/global-parameters.enum';
import { DefaultStatus } from '../../../shared/enums/status.enum';
import { Timezone } from '../../../shared/enums/timezone.enum';

@Entity('global_parameters')
export class GlobalParameter extends BaseEntity {
  // Currency & Pricing
  @Column({ type: 'enum', enum: Currency, default: Currency.USD })
  defaultCurrency: Currency;

  @Column({ default: 2 })
  decimalPlaces: number;

  // Date & Time
  @Column({ type: 'enum', enum: DateFormat, default: DateFormat.MM_DD_YYYY })
  dateFormat: DateFormat;

  @Column({ type: 'enum', enum: TimeFormat, default: TimeFormat.TWELVE_HOUR })
  timeFormat: TimeFormat;

  @Column({ type: 'enum', enum: Timezone, default: Timezone.UTC })
  defaultTimezone: Timezone;

  @Column({ type: 'enum', enum: WeekStartDay, default: WeekStartDay.SUNDAY })
  weekStartDay: WeekStartDay;

  // Units
  @Column({ type: 'enum', enum: DistanceUnit, default: DistanceUnit.KILOMETERS })
  distanceUnit: DistanceUnit;

  @Column({ type: 'enum', enum: TemperatureUnit, default: TemperatureUnit.CELSIUS })
  temperatureUnit: TemperatureUnit;

  // Ride Settings
  @Column({ default: 5 })
  maxCancellationTime: number;

  @Column({ default: 5 })
  driverSearchRadius: number;

  @Column({ default: 2 })
  maxWaitTime: number;

  @Column({ default: 30 })
  rideRequestTimeout: number;

  @Column({ default: true })
  allowRideScheduling: boolean;

  @Column({ default: true })
  allowRideSharing: boolean;

  // Driver Settings
  @Column({ type: 'decimal', precision: 2, scale: 1, default: 0.0 })
  minDriverRating: number;

  @Column({ default: 30 })
  documentExpiryAlert: number;

  @Column({ default: false })
  autoApproveDrivers: boolean;

  @Column({ default: true })
  requireBackgroundCheck: boolean;

  // Notification Settings
  @Column({ default: true })
  emailNotifications: boolean;

  @Column({ default: true })
  smsNotifications: boolean;

  @Column({ default: true })
  pushNotifications: boolean;

  // SMS Settings
  @Column({ default: true })
  enableSmsService: boolean;

  @Column({ type: 'enum', enum: DefaultStatus, default: DefaultStatus.ACTIVE })
  status: DefaultStatus;
}

