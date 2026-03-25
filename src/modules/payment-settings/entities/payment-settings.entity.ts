/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Column, Entity, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/entity/base.entity';
import { PaymentGateway } from '../../../shared/enums/payment-gateway.enum';
import { Currency } from '../../../shared/enums/currency.enum';

@Entity('payment_settings')
export class PaymentSettings extends BaseEntity {
  @Column({ type: 'enum', enum: PaymentGateway, unique: true, nullable: true })
  gatewayName: PaymentGateway;

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  minAmount: number;

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  maxAmount: number;

  @Column({ type: 'decimal', precision: 15, scale: 2, default: 0 })
  globalPaymentLimit: number;

  @Column({ default: false })
  enableAutoRefunds: boolean;

  @Column({ default: false })
  sendEmailNotifications: boolean;

  @Column({ default: false })
  enableWebhookEvents: boolean;

  @Column({ type: 'text', nullable: true })
  webhookUrl: string;

  @Column({ type: 'json', nullable: true })
  additionalSettings: object;
}

