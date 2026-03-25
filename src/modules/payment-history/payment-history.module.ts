/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Module, forwardRef } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PaymentGatewayConfig } from '../payment-gateway/entities/payment-gateway.entity';
import { PaymentGatewayService } from '../payment-gateway/payment-gateway.service';
import { PaymentSettingsModule } from '../payment-settings/payment-settings.module';
import { WalletModule } from '../wallet/wallet.module';
import { PaymentHistory } from './entities/payment-history.entity';
import { PaymentHistoryController } from './payment-history.controller';
import { PaymentHistoryService } from './payment-history.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([PaymentHistory, PaymentGatewayConfig]),
    PaymentSettingsModule,
    forwardRef(() => WalletModule),
  ],
  controllers: [PaymentHistoryController],
  providers: [
    { provide: 'IPaymentHistoryService', useClass: PaymentHistoryService },
    PaymentGatewayService,
  ],
  exports: ['IPaymentHistoryService'],
})
export class PaymentHistoryModule {}


