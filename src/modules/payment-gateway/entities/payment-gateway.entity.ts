/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../shared/entity/base.entity';
import { Currency } from '../../../shared/enums/currency.enum';
import { PaymentGateway } from '../../../shared/enums/payment-gateway.enum';
import { DefaultStatus } from '../../../shared/enums/status.enum';

@Entity('payment_gateways')
export class PaymentGatewayConfig extends BaseEntity {
  @Column({ type: 'enum', enum: PaymentGateway, unique: true })
  provider: PaymentGateway;

  @Column({ type: 'enum', enum: Currency, default: Currency.USD })
  currency: Currency;

  @Column({ type: 'enum', enum: DefaultStatus, default: DefaultStatus.DEACTIVE })
  status: DefaultStatus;

  @Column({ type: 'boolean', default: true })
  isTestMode: boolean;

  // Test Mode Keys
  @Column({ type: 'text', nullable: true })
  testPublicKey: string;

  @Column({ type: 'text', nullable: true })
  testSecretKey: string;

  @Column({ type: 'text', nullable: true })
  testWebhookSecret: string;

  @Column({ type: 'text', nullable: true })
  testClientId: string;

  @Column({ type: 'text', nullable: true })
  testClientSecret: string;

  // Live Mode Keys
  @Column({ type: 'text', nullable: true })
  livePublicKey: string;

  @Column({ type: 'text', nullable: true })
  liveSecretKey: string;

  @Column({ type: 'text', nullable: true })
  liveWebhookSecret: string;

  @Column({ type: 'text', nullable: true })
  liveClientId: string;

  @Column({ type: 'text', nullable: true })
  liveClientSecret: string;

  @Column({ type: 'text', nullable: true })
  apiEndpoint: string;

  @Column({ type: 'text', nullable: true })
  merchantId: string;
}

