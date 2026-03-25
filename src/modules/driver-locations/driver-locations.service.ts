/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DriverLocation } from './entities/driver-location.entity';
import { UpdateLocationDto } from './dto/update-location.dto';
import { MapsService } from '../maps/maps.service';

@Injectable()
export class DriverLocationsService {
  constructor(
    @InjectRepository(DriverLocation)
    private readonly locationRepository: Repository<DriverLocation>,
    private readonly mapsService: MapsService,
  ) {}

  async updateLocation(
    accountId: string,
    updateLocationDto: UpdateLocationDto,
  ): Promise<void> {
    await this.locationRepository.update(
      { accountId },
      { isActive: false },
    );

    const location = this.locationRepository.create({
      accountId,
      latitude: updateLocationDto.latitude,
      longitude: updateLocationDto.longitude,
      accuracy: updateLocationDto.accuracy,
      lastUpdated: new Date(),
      isActive: true,
    });

    await this.locationRepository.save(location);

    // Get address from coordinates (async, don't wait)
    this.updateLocationAddress(location.id, updateLocationDto.latitude, updateLocationDto.longitude)
      .catch(err => console.error('Failed to update address:', err));
  }

  async getDriverLocation(accountId: string): Promise<DriverLocation | null> {
    return this.locationRepository.findOne({
      where: { accountId, isActive: true },
    });
  }

  async deactivateLocation(accountId: string): Promise<void> {
    await this.locationRepository.update(
      { accountId, isActive: true },
      { isActive: false },
    );
  }

  private async updateLocationAddress(locationId: string, lat: number, lng: number): Promise<void> {
    try {
      const result = await this.mapsService.reverseGeocode({ lat, lng });
      
      await this.locationRepository.update(locationId, {
        address: result.address,
        city: result.city,
        state: result.state,
      });
    } catch (error) {
      console.error('Reverse geocoding failed:', error.message);
    }
  }
}
