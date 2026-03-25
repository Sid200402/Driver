/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../shared/entity/base.entity';
import { DefaultStatus } from '../../../shared/enums/status.enum';

@Entity('email_configs')
export class EmailConfig extends BaseEntity {
  @Column({ default: 'smtp.gmail.com' })
  smtpHost: string;

  @Column({ default: 587 })
  smtpPort: number;

  @Column()
  smtpUsername: string;

  @Column()
  smtpPassword: string;

  @Column({ default: 'Admin Panel' })
  fromName: string;

  @Column()
  fromEmail: string;

  @Column({ default: false })
  useSSL: boolean;

  @Column({ type: 'enum', enum: DefaultStatus, default: DefaultStatus.ACTIVE })
  status: DefaultStatus;
}

