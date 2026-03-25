/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Body, Controller, Post, Param, UseGuards, Get, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags, ApiResponse } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { ResponseMessage } from '../../core/decorators/response-message.decorator';
import { Roles } from '../../core/decorators/roles.decorator';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import { UserRoles } from '../../shared/enums/accouts.enum';
import type { IUser } from '../../core/interfaces/user.interface';
import { RideRatingsService } from './ride-ratings.service';
import { CreateRideRatingDto, RatingQueryDto, UserRatingStatsDto, RideRatingDetailsDto } from './dto';

@ApiTags('Ride Ratings')
@Controller('ride-ratings')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class RideRatingsController {
  constructor(private readonly rideRatingsService: RideRatingsService) {}

  @Post('rides/driver/:id')
  @ResponseMessage('DATA_001')
  @Roles(UserRoles.USER)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({
    summary: 'Rate driver after ride completion',
    description: 'User rates driver (1-5 stars) with optional feedback. Updates driver average rating automatically.',
  })
  async rateDriver(
    @Param('id') id: string,
    @Body() dto: CreateRideRatingDto,
    @CurrentUser() user: IUser,
  ) {
    const rating = await this.rideRatingsService.rateDriver(user.id, id, dto);
    return { data: rating };
  }

  @Post('rides/user/:id')
  @ResponseMessage('DATA_001')
  @Roles(UserRoles.DRIVER)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({
    summary: 'Rate user after ride completion',
    description: 'Driver rates user (1-5 stars) with optional feedback. Updates user average rating automatically.',
  })
  async rateUser(
    @Param('id') id: string,
    @Body() dto: CreateRideRatingDto,
    @CurrentUser() user: IUser,
  ) {
    const rating = await this.rideRatingsService.rateUser(user.id, id, dto);
    return { data: rating };
  }

  @Get('rides/:id')
  @ResponseMessage('DATA_001')
  @Roles(UserRoles.USER, UserRoles.DRIVER, UserRoles.ADMIN)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Get ratings for a specific ride' })
  @ApiResponse({ type: RideRatingDetailsDto })
  async getRideRatings(@Param('id') rideId: string) {
    const ratings = await this.rideRatingsService.getRideRatings(rideId);
    return { data: ratings };
  }

  @Get('stats/user/:id')
  @ResponseMessage('DATA_001')
  @Roles(UserRoles.USER, UserRoles.DRIVER, UserRoles.ADMIN)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Get user rating statistics' })
  @ApiResponse({ type: UserRatingStatsDto })
  async getUserRatingStats(@Param('id') accountId: string) {
    const stats = await this.rideRatingsService.getUserRatingStats(accountId);
    return { data: stats };
  }

  @Get('user/:id')
  @ResponseMessage('DATA_001')
  @Roles(UserRoles.USER, UserRoles.DRIVER, UserRoles.ADMIN)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Get user ratings with pagination and filters' })
  async getUserRatings(
    @Param('id') accountId: string,
    @Query() query: RatingQueryDto,
  ) {
    const result = await this.rideRatingsService.getUserRatings(accountId, query);
    return { data: result };
  }

  @Get('my-stats')
  @ResponseMessage('DATA_001')
  @Roles(UserRoles.USER, UserRoles.DRIVER)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Get current user rating statistics' })
  @ApiResponse({ type: UserRatingStatsDto })
  async getMyRatingStats(@CurrentUser() user: IUser) {
    const stats = await this.rideRatingsService.getUserRatingStats(user.id);
    return { data: stats };
  }

  @Get('my-ratings')
  @ResponseMessage('DATA_001')
  @Roles(UserRoles.USER, UserRoles.DRIVER)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Get current user ratings with pagination and filters' })
  async getMyRatings(
    @Query() query: RatingQueryDto,
    @CurrentUser() user: IUser,
  ) {
    const result = await this.rideRatingsService.getUserRatings(user.id, query);
    return { data: result };
  }
}
