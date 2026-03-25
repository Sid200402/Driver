/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Controller, Get, Post, Body, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { LiveTrackingService } from './live-tracking.service';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';

@ApiTags('Live Tracking')
@Controller('live-tracking')
@UseGuards(JwtAuthGuard)
export class LiveTrackingController {
  constructor(private readonly liveTrackingService: LiveTrackingService) {}

  @Get('nearby-drivers')
  @ApiOperation({ summary: 'Get nearby drivers' })
  @ApiResponse({ status: 200, description: 'List of nearby drivers' })
  async getNearbyDrivers(
    @Query('latitude') latitude: number,
    @Query('longitude') longitude: number,
    @Query('radius') radius: number = 5,
  ) {
    return this.liveTrackingService.getNearbyDrivers(latitude, longitude, radius);
  }

  @Post('calculate-route')
  @ApiOperation({ summary: 'Calculate route between two points' })
  @ApiResponse({ status: 200, description: 'Route information' })
  async calculateRoute(
    @Body() data: {
      origin: { latitude: number; longitude: number };
      destination: { latitude: number; longitude: number };
    },
  ) {
    return this.liveTrackingService.calculateRoute(data.origin, data.destination);
  }
}