/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../shared/entity/base.entity';
import { DefaultStatus } from '../../../shared/enums/status.enum';

@Entity('emergency_configs')
export class EmergencyConfig extends BaseEntity {
  @Column()
  message: string;

  @Column({ type: 'time' })
  timeFrom: string;

  @Column({ type: 'time' })
  timeTo: string;

  @Column()
  contactEmail: string;

  @Column({ default: false })
  isEnabled: boolean;

  @Column({ type: 'enum', enum: DefaultStatus, default: DefaultStatus.ACTIVE })
  status: DefaultStatus;
}


