/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReportsController } from './reports.controller';
import { ReportsService } from './services/reports.service';
import { VisualDataService } from './services/visual-data.service';

// Import entities
import { Ride } from '../rides/entities/ride.entity';
import { WalletTransaction } from '../wallet/entities/wallet-transaction.entity';
import { Wallet } from '../wallet/entities/wallet.entity';
import { Account } from '../account/entities/account.entity';
import { Driver } from '../drivers/entities/driver.entity';
import { Setting } from '../settings/entities/setting.entity';
import { PaymentHistory } from '../payment-history/entities/payment-history.entity';
import { TaxMaster } from '../tax-master/entities/tax-master.entity';
import { UserDetail } from '../user-details/entities/user-detail.entity';
import { LoginHistory } from '../login-history/entities/login-history.entity';
import { RideRating } from '../ride-ratings/entities/ride-rating.entity';

// Import modules
import { RidesModule } from '../rides/rides.module';
import { WalletModule } from '../wallet/wallet.module';
import { GlobalParametersModule } from '../global-parameters/global-parameters.module';
import { SettingsModule } from '../settings/settings.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Ride,
      WalletTransaction,
      Wallet,
      Account,
      Driver,
      Setting,
      PaymentHistory,
      TaxMaster,
      UserDetail,
      LoginHistory,
      RideRating
    ]),
    RidesModule,
    WalletModule,
    GlobalParametersModule,
    SettingsModule,
  ],
  controllers: [ReportsController],
  providers: [ReportsService, VisualDataService],
  exports: [ReportsService, VisualDataService],
})
export class ReportsModule {}