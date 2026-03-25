/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { ResponseMessage } from '../../core/decorators/response-message.decorator';
import { Roles } from '../../core/decorators/roles.decorator';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import type { IUser } from '../../core/interfaces/user.interface';
import { UserRoles } from '../../shared/enums/accouts.enum';
import { MESSAGE_CODES } from '../../shared/constants/message-codes';
import { MessageType } from '../../shared/enums/message-type.enum';
import { createSuccessResponse } from '../../shared/utils/response.util';
import { DriverLocationsService } from './driver-locations.service';
import { UpdateLocationDto } from './dto/update-location.dto';

@ApiTags('Driver Locations')
@Controller('driver-locations')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class DriverLocationsController {
  constructor(
    private readonly driverLocationsService: DriverLocationsService,
  ) {}

  @Post('update')
  @Roles(UserRoles.DRIVER)
  @Throttle({ default: { limit: 100, ttl: 60000 } })
  @ApiOperation({ summary: 'Update driver location' })
  async updateLocation(
    @Body() updateLocationDto: UpdateLocationDto,
    @CurrentUser() user: IUser,
  ) {
    await this.driverLocationsService.updateLocation(user.id, updateLocationDto);
    return createSuccessResponse(MESSAGE_CODES.DATA_UPDATED, MessageType.SUCCESS, {});
  }

  @Get('current')
  @Roles(UserRoles.DRIVER)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Get current driver location' })
  async getCurrentLocation(@CurrentUser() user: IUser) {
    const location = await this.driverLocationsService.getDriverLocation(user.id);
    return createSuccessResponse(MESSAGE_CODES.DATA_RETRIEVED, MessageType.SUCCESS, location);
  }
}
