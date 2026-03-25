/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Public } from '../../core/decorators/public.decorator';
import { MapsService } from './maps.service';

@ApiTags('Maps')
@Controller('maps')
export class MapsController {
  constructor(private readonly mapsService: MapsService) {}

  @Public()
  @Get('directions')
  @ApiOperation({ summary: 'Get route directions with polyline geometry' })
  @ApiQuery({ name: 'originLat', type: Number, description: 'Origin latitude' })
  @ApiQuery({ name: 'originLng', type: Number, description: 'Origin longitude' })
  @ApiQuery({ name: 'destLat', type: Number, description: 'Destination latitude' })
  @ApiQuery({ name: 'destLng', type: Number, description: 'Destination longitude' })
  async getDirections(
    @Query('originLat') originLat: number,
    @Query('originLng') originLng: number,
    @Query('destLat') destLat: number,
    @Query('destLng') destLng: number,
  ) {
    const result = await this.mapsService.getDirections(
      { lat: +originLat, lng: +originLng },
      { lat: +destLat, lng: +destLng },
    );
    return { success: true, data: result };
  }
}
