/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../shared/entity/base.entity';
import { DefaultStatus } from '../../../shared/enums/status.enum';

@Entity()
export class MaintenanceConfig extends BaseEntity {
  @Column({ default: false })
  isEnabled: boolean;

  @Column({ type: 'text', nullable: true })
  currentMessage: string;

  @Column({ default: true })
  allowAdminAccess: boolean;

  @Column({ type: 'json', nullable: true })
  whitelistedIps: string[];

  @Column({ type: 'timestamp', nullable: true, default: () => 'CURRENT_TIMESTAMP' })
  scheduledStartTime: Date;

  @Column({ type: 'timestamp', nullable: true })
  scheduledEndTime: Date;
}