/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { IsBoolean, IsEnum, IsNumber, IsOptional, Max, Min } from 'class-validator';
import { Currency } from '../../../shared/enums/currency.enum';
import { DateFormat, TimeFormat, WeekStartDay, DistanceUnit, TemperatureUnit } from '../../../shared/enums/global-parameters.enum';
import { Timezone } from '../../../shared/enums/timezone.enum';

export class UpdateGlobalParameterDto {
  // Currency & Pricing
  @IsEnum(Currency, { message: 'Default currency must be a valid currency code' })
  @IsOptional()
  defaultCurrency: Currency;

  @IsNumber({}, { message: 'Decimal places must be a number' })
  @Min(0, { message: 'Decimal places must be at least 0' })
  @Max(4, { message: 'Decimal places must not exceed 4' })
  @IsOptional()
  decimalPlaces: number;

  // Date & Time
  @IsEnum(DateFormat, { message: 'Date format must be a valid enum value' })
  @IsOptional()
  dateFormat: DateFormat;

  @IsEnum(TimeFormat, { message: 'Time format must be a valid enum value' })
  @IsOptional()
  timeFormat: TimeFormat;

  @IsEnum(Timezone, { message: 'Default timezone must be a valid timezone' })
  @IsOptional()
  defaultTimezone: Timezone;

  @IsEnum(WeekStartDay, { message: 'Week start day must be a valid enum value' })
  @IsOptional()
  weekStartDay: WeekStartDay;

  // Units
  @IsEnum(DistanceUnit, { message: 'Distance unit must be a valid enum value' })
  @IsOptional()
  distanceUnit: DistanceUnit;

  @IsEnum(TemperatureUnit, { message: 'Temperature unit must be a valid enum value' })
  @IsOptional()
  temperatureUnit: TemperatureUnit;

  // Ride Settings
  @IsNumber({}, { message: 'Max cancellation time must be a number' })
  @Min(1, { message: 'Max cancellation time must be at least 1 minute' })
  @Max(60, { message: 'Max cancellation time must not exceed 60 minutes' })
  @IsOptional()
  maxCancellationTime: number;

  @IsNumber({}, { message: 'Driver search radius must be a number' })
  @Min(1, { message: 'Driver search radius must be at least 1 km' })
  @Max(100, { message: 'Driver search radius must not exceed 100 km' })
  @IsOptional()
  driverSearchRadius: number;

  @IsNumber({}, { message: 'Max wait time must be a number' })
  @Min(1, { message: 'Max wait time must be at least 1 minute' })
  @Max(60, { message: 'Max wait time must not exceed 60 minutes' })
  @IsOptional()
  maxWaitTime: number;

  @IsNumber({}, { message: 'Ride request timeout must be a number' })
  @Min(10, { message: 'Ride request timeout must be at least 10 seconds' })
  @Max(300, { message: 'Ride request timeout must not exceed 300 seconds' })
  @IsOptional()
  rideRequestTimeout: number;

  @IsBoolean({ message: 'Allow ride scheduling must be a boolean' })
  @IsOptional()
  allowRideScheduling: boolean;

  @IsBoolean({ message: 'Allow ride sharing must be a boolean' })
  @IsOptional()
  allowRideSharing: boolean;

  // Driver Settings
  @IsNumber({}, { message: 'Min driver rating must be a number' })
  @Min(0.0, { message: 'Min driver rating must be at least 0.0' })
  @Max(5.0, { message: 'Min driver rating must not exceed 5.0' })
  @IsOptional()
  minDriverRating: number;

  @IsNumber({}, { message: 'Document expiry alert must be a number' })
  @Min(1, { message: 'Document expiry alert must be at least 1 day' })
  @Max(365, { message: 'Document expiry alert must not exceed 365 days' })
  @IsOptional()
  documentExpiryAlert: number;

  @IsBoolean({ message: 'Auto approve drivers must be a boolean' })
  @IsOptional()
  autoApproveDrivers: boolean;

  @IsBoolean({ message: 'Require background check must be a boolean' })
  @IsOptional()
  requireBackgroundCheck: boolean;

  // Notification Settings
  @IsBoolean({ message: 'Email notifications must be a boolean' })
  @IsOptional()
  emailNotifications: boolean;

  @IsBoolean({ message: 'SMS notifications must be a boolean' })
  @IsOptional()
  smsNotifications: boolean;

  @IsBoolean({ message: 'Push notifications must be a boolean' })
  @IsOptional()
  pushNotifications: boolean;
}

