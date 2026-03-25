/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PermissionsGuard } from '../../core/guards/permissions.guard';
import { AccountPermission } from '../account-perms/entities/account-perms.entity';
import { Ride } from './entities/ride.entity';
import { ServiceType } from '../service-types/entities/service-type.entity';
import { VehicleType } from '../vehicle-types/entities/vehicle-type.entity';
import { TransmissionType } from '../transmission-type/entities/transmission-type.entity';
import { PromoCode } from '../promo-code/entities/promo-code.entity';
import { Driver } from '../drivers/entities/driver.entity';
import { GlobalParameter } from '../global-parameters/entities/global-parameter.entity';
import { Wallet } from '../wallet/entities/wallet.entity';
import { CommissionRule } from '../commission-master/entities/commission-rule.entity';
import { TaxMaster } from '../tax-master/entities/tax-master.entity';
import { WalletThreshold } from '../wallet-threshold/entities/wallet-threshold.entity';
import { Account } from '../account/entities/account.entity';
import { UserDetail } from '../user-details/entities/user-detail.entity';
import { MapsModule } from '../maps/maps.module';
import { ZoneModule } from '../zone/zone.module';
import { WalletModule } from '../wallet/wallet.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { LiveDashboardModule } from '../live-dashboard/live-dashboard.module';
import { WebsocketModule } from '../websocket/websocket.module';
import { EmailModule } from '../email/email.module';
import { GlobalParametersModule } from '../global-parameters/global-parameters.module';
import { DriversModule } from '../drivers/drivers.module';
import { SettingsModule } from '../settings/settings.module';
import { RidesController } from './rides.controller';
import { DriverAnalyticsController } from './driver-analytics.controller';
import { RidesService } from './rides.service';
import { RideBookingService } from './services/ride-booking.service';
import { DriverMatchingService } from './services/driver-matching.service';
import { RideAcceptanceService } from './services/ride-acceptance.service';
import { RideArrivalService } from './services/ride-arrival.service';
import { RideStartService } from './services/ride-start.service';
import { RideCompletionService } from './services/ride-completion.service';
import { RideSchedulerService } from './services/ride-timeout.service';
import { SafetyCheckService } from './services/safety-check.service';
import { DriverAnalyticsService } from './services/driver-analytics.service';
import { RideCleanupService } from './services/ride-cleanup.service';
import { RideCancellationService } from './services/ride-cancellation.service';
import { RideReportService } from './services/ride-report.service';
import { RideNotificationCleanupService } from './services/ride-notification-cleanup.service';
import { SafetyCheck } from './entities/safety-check.entity';
import { Setting } from '../settings/entities/setting.entity';
import { DriverLocationsModule } from '../driver-locations/driver-locations.module';
import { RideCalculationService } from './services/ride-calculation.service';
import { Notification } from '../notifications/entities/notification.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Ride,
      SafetyCheck,
      ServiceType,
      VehicleType,
      TransmissionType,
      PromoCode,
      Driver,
      GlobalParameter,
      Wallet,
      CommissionRule,
      TaxMaster,
      WalletThreshold,
      Account,
      UserDetail,
      AccountPermission,
      Setting,
      Notification,
    ]),
    MapsModule,
    ZoneModule,
    WalletModule,
    NotificationsModule,
    LiveDashboardModule,
    EmailModule,
    GlobalParametersModule,
    SettingsModule,
    DriverLocationsModule,
    forwardRef(() => WebsocketModule),
    forwardRef(() => DriversModule),
  ],
  controllers: [RidesController, DriverAnalyticsController],
  providers: [
    RidesService,
    RideBookingService,
    DriverMatchingService,
    RideAcceptanceService,
    RideArrivalService,
    RideStartService,
    RideCompletionService,
    RideCancellationService,
    RideSchedulerService,
    SafetyCheckService,
    DriverAnalyticsService,
    RideCleanupService,
    RideReportService,
    RideNotificationCleanupService,
    RideCalculationService,
    PermissionsGuard,
  ],
  exports: [
    RidesService,
    RideBookingService,
    DriverMatchingService,
    RideAcceptanceService,
    RideArrivalService,
    RideStartService,
    RideCompletionService,
    RideReportService,
    RideCalculationService,
  ],
})
export class RidesModule {}

