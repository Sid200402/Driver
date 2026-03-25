/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable, Logger } from '@nestjs/common';
import { MapsService } from '../../maps/maps.service';
import { DriverLocationsService } from '../../driver-locations/driver-locations.service';
import { Ride } from '../entities/ride.entity';

@Injectable()
export class RideCalculationService {
  private readonly logger = new Logger(RideCalculationService.name);

  constructor(
    private readonly mapsService: MapsService,
    private readonly driverLocationsService: DriverLocationsService,
  ) {}

  /**
   * Calculate duration from driver's current location to pickup location
   */
  async calculateDriverToPickupDuration(driverAccountId: string, pickupLat: number, pickupLng: number): Promise<{
    duration: number; // in minutes
    estimatedArrivalAt: Date;
  }> {
    try {
      // Get driver's current location
      const driverLocation = await this.driverLocationsService.getDriverLocation(driverAccountId);
      
      if (!driverLocation) {
        // Default to 10 minutes if no location found
        return {
          duration: 10,
          estimatedArrivalAt: new Date(Date.now() + 10 * 60 * 1000)
        };
      }

      // Calculate route from driver to pickup
      const directions = await this.mapsService.getDirections(
        { lat: driverLocation.latitude, lng: driverLocation.longitude },
        { lat: pickupLat, lng: pickupLng }
      );

      const durationMinutes = Math.round(directions.duration / 60);
      const estimatedArrivalAt = new Date(Date.now() + directions.duration * 1000);

      return {
        duration: durationMinutes,
        estimatedArrivalAt
      };
    } catch (error) {
      this.logger.warn(`Failed to calculate driver to pickup duration: ${error.message}`);
      
      // Fallback calculation using straight-line distance
      const driverLocation = await this.driverLocationsService.getDriverLocation(driverAccountId);
      if (driverLocation) {
        const distance = this.calculateHaversineDistance(
          driverLocation.latitude,
          driverLocation.longitude,
          pickupLat,
          pickupLng
        );
        
        // Assume average speed of 30 km/h in city
        const durationMinutes = Math.round((distance / 30) * 60);
        const estimatedArrivalAt = new Date(Date.now() + durationMinutes * 60 * 1000);
        
        return {
          duration: Math.max(5, durationMinutes), // Minimum 5 minutes
          estimatedArrivalAt
        };
      }

      // Ultimate fallback
      return {
        duration: 15,
        estimatedArrivalAt: new Date(Date.now() + 15 * 60 * 1000)
      };
    }
  }

  /**
   * Calculate countdown end time for hourly/daily rides
   */
  calculateCountdownEndTime(ride: Ride): Date | null {
    if (!ride.startedAt) {
      return null;
    }

    const startTime = new Date(ride.startedAt);
    
    if (ride.hours && ride.hours > 0) {
      // Hourly ride - add hours to start time
      return new Date(startTime.getTime() + ride.hours * 60 * 60 * 1000);
    } else if (ride.days && ride.days > 0) {
      // Daily ride - add days to start time
      return new Date(startTime.getTime() + ride.days * 24 * 60 * 60 * 1000);
    }

    return null;
  }

  /**
   * Get countdown information for active ride
   */
  getCountdownInfo(ride: Ride): {
    countdownEndTime: Date | null;
    remainingTime: number | null; // in milliseconds
    remainingHours: number | null;
    remainingMinutes: number | null;
    remainingDays: number | null;
    isExpired: boolean;
    countdownType: 'HOURLY' | 'DAILY' | null;
  } {
    const countdownEndTime = this.calculateCountdownEndTime(ride);
    
    if (!countdownEndTime) {
      return {
        countdownEndTime: null,
        remainingTime: null,
        remainingHours: null,
        remainingMinutes: null,
        remainingDays: null,
        isExpired: false,
        countdownType: null
      };
    }

    const now = new Date();
    const remainingTime = countdownEndTime.getTime() - now.getTime();
    const isExpired = remainingTime <= 0;

    const remainingHours = Math.max(0, Math.floor(remainingTime / (1000 * 60 * 60)));
    const remainingMinutes = Math.max(0, Math.floor((remainingTime % (1000 * 60 * 60)) / (1000 * 60)));
    const remainingDays = Math.max(0, Math.floor(remainingTime / (1000 * 60 * 60 * 24)));

    const countdownType = ride.hours && ride.hours > 0 ? 'HOURLY' : 'DAILY';

    return {
      countdownEndTime,
      remainingTime: Math.max(0, remainingTime),
      remainingHours,
      remainingMinutes,
      remainingDays,
      isExpired,
      countdownType
    };
  }

  /**
   * Calculate estimated arrival time based on current time and duration
   */
  calculateEstimatedArrival(durationMinutes: number): Date {
    return new Date(Date.now() + durationMinutes * 60 * 1000);
  }

  /**
   * Calculate straight-line distance between two points (Haversine formula)
   */
  private calculateHaversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Earth's radius in kilometers
    const dLat = this.toRad(lat2 - lat1);
    const dLon = this.toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRad(lat1)) *
        Math.cos(this.toRad(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private toRad(degrees: number): number {
    return degrees * (Math.PI / 180);
  }
}