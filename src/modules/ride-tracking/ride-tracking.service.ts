/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable, Logger, Inject, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { RideLocationHistory } from './entities/ride-location-history.entity';
import { Ride } from '../rides/entities/ride.entity';
import { MapsService } from '../maps/maps.service';
import { ILocationUpdate, IRideTrackingData, IActiveRideCache } from './interfaces/ride-tracking.interface';

@Injectable()
export class RideTrackingService {
  private readonly logger = new Logger(RideTrackingService.name);
  private readonly CACHE_TTL = 3600;
  private readonly ACTIVE_RIDE_PREFIX = 'active_ride:';

  constructor(
    @InjectRepository(RideLocationHistory)
    private readonly locationHistoryRepo: Repository<RideLocationHistory>,
    @InjectRepository(Ride)
    private readonly rideRepo: Repository<Ride>,
    @Inject(CACHE_MANAGER)
    private readonly cacheManager: Cache,
    private readonly mapsService: MapsService,
  ) {}

  async updateDriverLocation(data: ILocationUpdate): Promise<void> {
    const { rideId, driverId, latitude, longitude, speed, bearing, accuracy } = data;

    const cacheKey = `${this.ACTIVE_RIDE_PREFIX}${rideId}`;
    const activeRide: IActiveRideCache = {
      rideId,
      driverId,
      userId: '',
      status: 'active',
      latitude,
      longitude,
      lastUpdate: Date.now(),
    };

    await this.cacheManager.set(cacheKey, activeRide, this.CACHE_TTL);

    await this.locationHistoryRepo.save({
      rideId,
      driverId,
      latitude,
      longitude,
      speed,
      bearing,
      accuracy,
    });

    this.logger.log(`Location updated for ride ${rideId}`);
  }

  async getRideTrackingData(rideId: string): Promise<IRideTrackingData> {
    const cacheKey = `${this.ACTIVE_RIDE_PREFIX}${rideId}`;
    const cachedData = await this.cacheManager.get<IActiveRideCache>(cacheKey);

    const ride = await this.rideRepo.findOne({
      where: { id: rideId },
      relations: ['driverAccount', 'driverAccount.driver', 'userAccount'],
    });

    if (!ride) {
      throw new NotFoundException('Ride not found');
    }

    const currentLocation = cachedData
      ? { latitude: cachedData.latitude, longitude: cachedData.longitude, timestamp: new Date(cachedData.lastUpdate) }
      : { latitude: ride.pickupLatitude, longitude: ride.pickupLongitude, timestamp: new Date() };

    const destination = { lat: ride.dropoffLatitude, lng: ride.dropoffLongitude };
    const origin = { lat: currentLocation.latitude, lng: currentLocation.longitude };

    const [eta, directions] = await Promise.all([
      this.mapsService.calculateETA(origin, destination),
      this.mapsService.getDirections(origin, destination).catch(() => ({ polyline: '', distance: 0, duration: 0 }))
    ]);

    return {
      rideId: ride.id,
      status: ride.status,
      currentLocation,
      driver: {
        id: ride.driverAccount?.id || '',
        name: ride.driverAccount?.driver?.name || '',
        phone: ride.driverAccount?.phoneNumber || '',
        rating: ride.driverAccount?.driver?.rating || 0,
      },
      route: {
        polyline: directions.polyline || '',
        distance: ride.distance || 0,
        duration: ride.duration || 0,
      },
      eta: {
        minutes: eta.durationInMinutes,
        distance: eta.distanceInKm,
      },
    };
  }

  async getLocationHistory(rideId: string): Promise<RideLocationHistory[]> {
    return this.locationHistoryRepo.find({
      where: { rideId },
      order: { timestamp: 'ASC' },
    });
  }

  async calculateDistanceTraveled(rideId: string): Promise<number> {
    const locations = await this.getLocationHistory(rideId);
    
    if (locations.length < 2) return 0;

    let totalDistance = 0;
    for (let i = 1; i < locations.length; i++) {
      const prev = { lat: Number(locations[i - 1].latitude), lng: Number(locations[i - 1].longitude) };
      const curr = { lat: Number(locations[i].latitude), lng: Number(locations[i].longitude) };
      
      const distance = this.calculateHaversineDistance(prev, curr);
      totalDistance += distance;
    }

    return Math.round(totalDistance * 100) / 100;
  }

  async clearRideCache(rideId: string): Promise<void> {
    const cacheKey = `${this.ACTIVE_RIDE_PREFIX}${rideId}`;
    await this.cacheManager.del(cacheKey);
  }

  private calculateHaversineDistance(point1: { lat: number; lng: number }, point2: { lat: number; lng: number }): number {
    const R = 6371;
    const dLat = this.toRad(point2.lat - point1.lat);
    const dLon = this.toRad(point2.lng - point1.lng);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRad(point1.lat)) * Math.cos(this.toRad(point2.lat)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private toRad(degrees: number): number {
    return degrees * (Math.PI / 180);
  }
}
