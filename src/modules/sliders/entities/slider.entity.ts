/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../shared/entity/base.entity';
import {
  SliderStatus,
  SliderType,
} from '../../../shared/enums/slider.enum';


@Entity('sliders')
export class Slider extends BaseEntity {
  @Column({ type: 'varchar', length: 200 })
  title: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'varchar', length: 500 })
  imageUrl: string;

  @Column({ type: 'enum', enum: SliderType, default: SliderType.BANNER })
  type: SliderType;

  @Column({ type: 'enum', enum: SliderStatus, default: SliderStatus.ACTIVE })
  status: SliderStatus;

  @Column({ type: 'int', default: 0 })
  sortOrder: number;
}


