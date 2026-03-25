/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../shared/entity/base.entity';
import { EmailTemplateCategory, EmailTemplateType } from '../../../shared/enums/email.enum';
import { DefaultStatus } from '../../../shared/enums/status.enum';

@Entity('email_templates')
export class EmailTemplate extends BaseEntity {
  @Column({ type: 'enum', enum: EmailTemplateType, unique: true })
  type: EmailTemplateType;

  @Column({ type: 'enum', enum: EmailTemplateCategory })
  category: EmailTemplateCategory;

  @Column()
  name: string;

  @Column()
  subject: string;

  @Column({ type: 'text' })
  htmlBody: string;

  @Column({ type: 'text', nullable: true })
  textBody: string;

  @Column({ nullable: true })
  variable1: string;

  @Column({ nullable: true })
  variable2: string;

  @Column({ nullable: true })
  variable3: string;

  @Column({ type: 'enum', enum: DefaultStatus, default: DefaultStatus.ACTIVE })
  status: DefaultStatus;
}

