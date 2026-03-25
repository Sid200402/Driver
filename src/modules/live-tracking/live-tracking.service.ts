/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { DriverLocation } from '../driver-locations/entities/driver-location.entity';
import { Driver } from '../drivers/entities/driver.entity';
import { CacheService } from '../../core/services/cache.service';
import { DriverActiveStatus } from '../../shared/enums/driver-active-status.enum';

interface LocationData {
  latitude: number;
  longitude: number;
  accuracy?: number;
  heading?: number;
  speed?: number;
  timestamp: number;
}

export interface NearbyDriver {
  driverId: string;
  name: string;
  latitude: number;
  longitude: number;
  distance: number;
  vehicleType: string;
  rating: number;
}

@Injectable()
export class LiveTrackingService {
  private dbSaveInterval = 60000; // Save to DB every 60 seconds
  private lastDbSave = new Map<string, number>();

  constructor(
    @InjectRepository(DriverLocation)
    private readonly locationRepository: Repository<DriverLocation>,
    @InjectRepository(Driver)
    private readonly driverRepository: Repository<Driver>,
    private readonly cacheService: CacheService,
  ) {}

  async updateDriverLocation(driverId: string, location: LocationData): Promise<void> {
    // Store in cache for real-time access (30 sec TTL)
    await this.cacheService.set(`driver:location:${driverId}`, location, 30);

    // Save to DB periodically (every 60 seconds) for historical tracking
    const now = Date.now();
    const lastSave = this.lastDbSave.get(driverId) || 0;
    
    if (now - lastSave >= this.dbSaveInterval) {
      this.lastDbSave.set(driverId, now);
      
      await this.locationRepository.update(
        { accountId: driverId },
        { isActive: false },
      );

      const driverLocation = this.locationRepository.create({
        accountId: driverId,
        latitude: location.latitude,
        longitude: location.longitude,
        accuracy: location.accuracy,
        lastUpdated: new Date(),
        isActive: true,
      });

      await this.locationRepository.save(driverLocation);
    }
  }

  async updateUserLocation(userId: string, location: LocationData): Promise<void> {
    // Store in cache for real-time access (30 sec TTL)
    await this.cacheService.set(`user:location:${userId}`, location, 30);
  }

  async getDriverLocationFromCache(driverId: string): Promise<LocationData | null> {
    return this.cacheService.get<LocationData>(`driver:location:${driverId}`);
  }

  async getUserLocationFromCache(userId: string): Promise<LocationData | null> {
    return this.cacheService.get<LocationData>(`user:location:${userId}`);
  }

  async saveDriverLocationToDb(driverId: string): Promise<void> {
    const location = await this.cacheService.get<LocationData>(`driver:location:${driverId}`);
    
    if (location) {
      await this.locationRepository.update(
        { accountId: driverId },
        { isActive: false },
      );

      const driverLocation = this.locationRepository.create({
        accountId: driverId,
        latitude: location.latitude,
        longitude: location.longitude,
        accuracy: location.accuracy,
        lastUpdated: new Date(),
        isActive: true,
      });

      await this.locationRepository.save(driverLocation);
    }
  }

  async getNearbyDrivers(
    latitude: number,
    longitude: number,
    radiusKm: number = 5,
  ): Promise<NearbyDriver[]> {
    // Get online drivers from DB
    const onlineDrivers = await this.driverRepository.find({
      where: { activeStatus: DriverActiveStatus.ONLINE },
    });

    const nearbyDrivers: NearbyDriver[] = [];

    // Check cache for real-time locations
    for (const driver of onlineDrivers) {
      const cachedLocation = await this.cacheService.get<LocationData>(
        `driver:location:${driver.accountId}`,
      );

      if (cachedLocation) {
        const distance = this.calculateDistance(
          latitude,
          longitude,
          cachedLocation.latitude,
          cachedLocation.longitude,
        );

        if (distance <= radiusKm) {
          nearbyDrivers.push({
            driverId: driver.id,
            name: driver.name,
            latitude: cachedLocation.latitude,
            longitude: cachedLocation.longitude,
            distance,
            vehicleType: 'Standard',
            rating: Number(driver.rating) || 0,
          });
        }
      }
    }

    return nearbyDrivers.sort((a, b) => a.distance - b.distance).slice(0, 20);
  }

  async calculateRoute(
    origin: { latitude: number; longitude: number },
    destination: { latitude: number; longitude: number },
  ): Promise<any> {
    // Simple route calculation - in production, use Google Maps API or similar
    const distance = this.calculateDistance(
      origin.latitude,
      origin.longitude,
      destination.latitude,
      destination.longitude,
    );

    return {
      distance: distance,
      duration: Math.round(distance * 2), // Rough estimate: 2 minutes per km
      polyline: this.generateSimplePolyline(origin, destination),
    };
  }

  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth's radius in km
    const dLat = this.toRadians(lat2 - lat1);
    const dLon = this.toRadians(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRadians(lat1)) *
        Math.cos(this.toRadians(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  private generateSimplePolyline(
    origin: { latitude: number; longitude: number },
    destination: { latitude: number; longitude: number },
  ): string {
    // Simple straight line polyline - in production, use proper routing service
    return `${origin.latitude},${origin.longitude};${destination.latitude},${destination.longitude}`;
  }
}