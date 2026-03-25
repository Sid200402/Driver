/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RideRating } from './entities/ride-rating.entity';
import { Ride } from '../rides/entities/ride.entity';
import { Driver } from '../drivers/entities/driver.entity';
import { UserDetail } from '../user-details/entities/user-detail.entity';
import { RideRatingsService } from './ride-ratings.service';
import { RideRatingsController } from './ride-ratings.controller';

@Module({
  imports: [TypeOrmModule.forFeature([RideRating, Ride, Driver, UserDetail])],
  controllers: [RideRatingsController],
  providers: [RideRatingsService],
  exports: [TypeOrmModule, RideRatingsService],
})
export class RideRatingsModule {}
