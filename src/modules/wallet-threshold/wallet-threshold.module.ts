/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WalletThresholdService } from './wallet-threshold.service';
import { WalletThresholdController } from './wallet-threshold.controller';
import { WalletThreshold } from './entities/wallet-threshold.entity';

@Module({
  imports: [TypeOrmModule.forFeature([WalletThreshold])],
  controllers: [WalletThresholdController],
  providers: [WalletThresholdService],
  exports: [WalletThresholdService],
})
export class WalletThresholdModule {}
