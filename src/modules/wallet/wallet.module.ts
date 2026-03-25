/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WalletService } from './wallet.service';
import { WalletController } from './wallet.controller';
import { WalletGateway } from './wallet.gateway';
import { WalletReminderService } from './wallet-reminder.service';
import { WalletReportService } from './wallet-report.service';
import { Wallet } from './entities/wallet.entity';
import { WalletTransaction } from './entities/wallet-transaction.entity';
import { PaymentHistory } from '../payment-history/entities/payment-history.entity';
import { Account } from '../account/entities/account.entity';
import { Driver } from '../drivers/entities/driver.entity';
import { DriverService } from '../drivers/entities/driver-service.entity';
import { WalletThreshold } from '../wallet-threshold/entities/wallet-threshold.entity';
import { Setting } from '../settings/entities/setting.entity';
import { PaymentSettingsModule } from '../payment-settings/payment-settings.module';
import { PaymentGatewayModule } from '../payment-gateway/payment-gateway.module';
import { EmailModule } from '../email/email.module';
import { LiveDashboardModule } from '../live-dashboard/live-dashboard.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { SettingsModule } from '../settings/settings.module';
import { GlobalParametersModule } from '../global-parameters/global-parameters.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Wallet,
      WalletTransaction,
      PaymentHistory,
      Account,
      Driver,
      DriverService,
      WalletThreshold,
      Setting
    ]),
    PaymentSettingsModule,
    PaymentGatewayModule,
    EmailModule,
    LiveDashboardModule,
    NotificationsModule,
    SettingsModule,
    GlobalParametersModule,
  ],
  controllers: [WalletController],
  providers: [WalletService, WalletGateway, WalletReminderService, WalletReportService],
  exports: [WalletService, WalletReportService],
})
export class WalletModule {}
