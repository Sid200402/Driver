/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../shared/entity/base.entity';
import { NewsletterCategory } from '../../../shared/enums/newsletter.enum';
import { DefaultStatus } from '../../../shared/enums/status.enum';

@Entity('news_letters')
export class NewsLetter extends BaseEntity {
  @Column({ length: 200 })
  title: string;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'text', nullable: true })
  icon: string;

  @Column({
    type: 'enum',
    enum: NewsletterCategory,
  })
  category: NewsletterCategory;

  @Column({
    type: 'enum',
    enum: DefaultStatus,
    default: DefaultStatus.ACTIVE,
  })
  status: DefaultStatus;
}


