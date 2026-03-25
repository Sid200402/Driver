/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CacheService } from '../../core/services/cache.service';
import { Currency } from '../../shared/enums/currency.enum';
import { DistanceUnit, TemperatureUnit } from '../../shared/enums/global-parameters.enum';
import { DefaultStatus } from '../../shared/enums/status.enum';
import { Timezone } from '../../shared/enums/timezone.enum';
import type { UpdateGlobalParameterDto } from './dto/global-parameter.dto';
import { GlobalParameter } from './entities/global-parameter.entity';
import { IGlobalParametersService } from './interfaces/global-parameters-service.interface';

@Injectable()
export class GlobalParametersService implements IGlobalParametersService {
  private readonly CACHE_TTL = 300;

  constructor(
    @InjectRepository(GlobalParameter)
    private readonly globalParameterRepository: Repository<GlobalParameter>,
    private readonly cacheService: CacheService,
  ) {
    this.initializeDefaultParameters();
  }

  private async invalidateCache(): Promise<void> {
    const keys = await this.cacheService.getKeys('global-parameter*');
    await Promise.all(keys.map(key => this.cacheService.del(key)));
  }

  async getGlobalParameters(): Promise<GlobalParameter> {
    const cacheKey = 'global-parameters:active';
    let parameters = await this.cacheService.get<GlobalParameter>(cacheKey);

    if (!parameters) {
      parameters = await this.globalParameterRepository.findOne({
        where: { status: DefaultStatus.ACTIVE },
      });

      if (!parameters) {
        parameters = await this.createDefaultParameters();
      }

      await this.cacheService.set(cacheKey, parameters, this.CACHE_TTL);
    }

    return parameters;
  }

  async updateGlobalParameters(updateDto: UpdateGlobalParameterDto, updatedBy?: string): Promise<GlobalParameter> {
    const parameters = await this.getGlobalParameters();
    Object.assign(parameters, updateDto);
    if (updatedBy) {
      parameters.updatedBy = updatedBy;
    }
    const result = await this.globalParameterRepository.save(parameters);
    await this.invalidateCache();
    return result;
  }

  async updateCurrency(currency: Currency): Promise<GlobalParameter> {
    const parameters = await this.getGlobalParameters();
    parameters.defaultCurrency = currency;
    const result = await this.globalParameterRepository.save(parameters);
    await this.invalidateCache();
    return result;
  }

  async updateDistanceUnit(unit: DistanceUnit): Promise<GlobalParameter> {
    const parameters = await this.getGlobalParameters();
    parameters.distanceUnit = unit;
    const result = await this.globalParameterRepository.save(parameters);
    await this.invalidateCache();
    return result;
  }

  async updateTemperatureUnit(unit: TemperatureUnit): Promise<GlobalParameter> {
    const parameters = await this.getGlobalParameters();
    parameters.temperatureUnit = unit;
    const result = await this.globalParameterRepository.save(parameters);
    await this.invalidateCache();
    return result;
  }

  async updateTimezone(timezone: Timezone): Promise<GlobalParameter> {
    const parameters = await this.getGlobalParameters();
    parameters.defaultTimezone = timezone;
    const result = await this.globalParameterRepository.save(parameters);
    await this.invalidateCache();
    return result;
  }

  private async createDefaultParameters(): Promise<GlobalParameter> {
    const parameters = this.globalParameterRepository.create({
      // Currency & Pricing
      defaultCurrency: Currency.INR,
      decimalPlaces: 2,
      
      // Date & Time
      defaultTimezone: Timezone.UTC,
      distanceUnit: DistanceUnit.KILOMETERS,
      temperatureUnit: TemperatureUnit.CELSIUS,
      
      // Ride Settings - Critical for ride matching
      maxCancellationTime: 5, // minutes
      driverSearchRadius: 10, // km - starting radius
      maxWaitTime: 2, // minutes - total search time
      rideRequestTimeout: 30, // seconds - per driver timeout
      allowRideScheduling: true,
      allowRideSharing: false,
      
      // Driver Settings
      minDriverRating: 4.0,
      documentExpiryAlert: 30, // days
      autoApproveDrivers: false,
      requireBackgroundCheck: true,
      
      // Notification Settings
      emailNotifications: true,
      smsNotifications: true,
      pushNotifications: true,
      enableSmsService: true,
      
      status: DefaultStatus.ACTIVE
    });

    console.log('=== CREATING DEFAULT GLOBAL PARAMETERS ===');
    console.log('Driver Search Radius:', parameters.driverSearchRadius, 'km');
    console.log('Ride Request Timeout:', parameters.rideRequestTimeout, 'seconds');
    console.log('Max Wait Time:', parameters.maxWaitTime, 'minutes');
    console.log('Max Cancellation Time:', parameters.maxCancellationTime, 'minutes');
    console.log('Allow Ride Scheduling:', parameters.allowRideScheduling);
    console.log('==========================================');

    return this.globalParameterRepository.save(parameters);
  }

  private async initializeDefaultParameters(): Promise<void> {
    try {
      const exists = await this.globalParameterRepository.findOne({
        where: { status: DefaultStatus.ACTIVE },
      });

      if (!exists) {
        console.log('No active global parameters found. Creating defaults...');
        await this.createDefaultParameters();
        console.log('✅ Default global parameters created successfully');
      }
    } catch (error) {
      console.error('❌ Failed to initialize global parameters:', error);
      // Don't throw error to prevent app startup failure
    }
  }
}

