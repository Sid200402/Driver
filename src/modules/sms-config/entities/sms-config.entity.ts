/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../shared/entity/base.entity';
import { DefaultStatus } from '../../../shared/enums/status.enum';

@Entity('sms_config')
export class SmsConfig extends BaseEntity {
  @Column({ type: 'varchar', length: 255 })
  apiKey: string;

  @Column({ type: 'varchar', length: 50 })
  senderId: string;

  @Column({ type: 'varchar', length: 100 })
  route: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  baseUrl: string;

  @Column({ type: 'enum', enum: DefaultStatus, default: DefaultStatus.ACTIVE })
  status: DefaultStatus;
}
