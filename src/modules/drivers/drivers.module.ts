/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DriversController } from './drivers.controller';
import { DriversService } from './drivers.service';
import { Driver } from './entities/driver.entity';
import { DriverDocument } from './entities/driver-document.entity';
import { DriverLocation } from '../driver-locations/entities/driver-location.entity';
import { DriverLicense } from './entities/driver-license.entity';
import { DriverService } from './entities/driver-service.entity';
import { ApplicationMonitoring } from '../application-monitoring/entities/application-monitoring.entity';
import { Account } from '../account/entities/account.entity';
import { Ride } from '../rides/entities/ride.entity';
import { RideRating } from '../ride-ratings/entities/ride-rating.entity';
import { NotificationsModule } from '../notifications/notifications.module';
import { EmailModule } from '../email/email.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Driver,
      DriverDocument,
      DriverLocation,
      DriverLicense,
      DriverService,
      ApplicationMonitoring,
      Account,
      Ride,
      RideRating,
    ]),
    NotificationsModule,
    EmailModule,
  ],
  controllers: [DriversController],
  providers: [
    {
      provide: 'IDriversService',
      useClass: DriversService,
    },
    DriversService,
  ],
  exports: [DriversService, 'IDriversService'],
})
export class DriversModule {}

