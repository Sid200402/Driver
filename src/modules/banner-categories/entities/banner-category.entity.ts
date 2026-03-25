/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Column, Entity, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../shared/entity/base.entity';
import { DefaultStatus } from '../../../shared/enums/status.enum';
import { Banner } from '../../banners/entities/banner.entity';
import { BannerType } from 'src/shared/enums/banner.enum';


@Entity('banner_categories')
export class BannerCategory extends BaseEntity {
  @Column({ type: 'varchar', length: 200 })
  title: BannerType;

  @Column({ type: 'enum', enum: DefaultStatus, default: DefaultStatus.PENDING })
  status: DefaultStatus;

  @OneToMany(() => Banner, (banner) => banner.category)
  banners: Banner[];
}
