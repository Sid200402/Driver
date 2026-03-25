/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { RideTrackingService } from './ride-tracking.service';
import { UpdateLocationDto } from './dto/update-location.dto';
import { TrackRideDto } from './dto/track-ride.dto';

@Controller('ride-tracking')
export class RideTrackingController {
  constructor(private readonly trackingService: RideTrackingService) {}

  @Post('location')
  async updateLocation(@Body() updateLocationDto: UpdateLocationDto) {
    await this.trackingService.updateDriverLocation({
      rideId: updateLocationDto.rideId,
      driverId: '',
      latitude: updateLocationDto.latitude,
      longitude: updateLocationDto.longitude,
      speed: updateLocationDto.speed,
      bearing: updateLocationDto.bearing,
      accuracy: updateLocationDto.accuracy,
      timestamp: new Date(),
    });

    return { success: true, message: 'Location updated successfully' };
  }

  @Get(':rideId')
  async getTrackingData(@Param('rideId') rideId: string) {
    const trackingData = await this.trackingService.getRideTrackingData(rideId);
    return { success: true, data: trackingData };
  }

  @Get(':rideId/history')
  async getLocationHistory(@Param('rideId') rideId: string) {
    const history = await this.trackingService.getLocationHistory(rideId);
    return { success: true, data: history };
  }

  @Get(':rideId/distance')
  async getDistanceTraveled(@Param('rideId') rideId: string) {
    const distance = await this.trackingService.calculateDistanceTraveled(rideId);
    return { success: true, distance };
  }
}
