/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Column, Entity, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../shared/entity/base.entity';
import { DefaultStatus } from '../../../shared/enums/status.enum';
import { FaqType } from '../../../shared/enums/faq-type.enum';
import { Faq } from '../../faq/entities/faq.entity';

@Entity('faq_categories')
export class FaqCategory extends BaseEntity {
  @Column()
  name: string;

  @Column({ type: 'enum', enum: FaqType, default: FaqType.DRIVER })
  type: FaqType;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'int', default: 0 })
  order: number;

  @Column({ type: 'enum', enum: DefaultStatus, default: DefaultStatus.ACTIVE })
  status: DefaultStatus;

  @OneToMany(() => Faq, faq => faq.category)
  faqs: Faq[];
}
