/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Column, Entity } from 'typeorm';
import { BaseEntity } from '../../../shared/entity/base.entity';
import { DefaultStatus } from '../../../shared/enums/status.enum';

@Entity('serial_numbers')
export class SerialNumber extends BaseEntity {
  @Column()
  moduleName: string;

  @Column({ type: 'bigint', default: 0 })
  currentSequence: number;

  @Column({ type: 'varchar', length: 10, default: '' })
  prefix: string;

  @Column({ type: 'int', default: 3 })
  paddingLength: number;

  @Column({ type: 'enum', enum: DefaultStatus, default: DefaultStatus.ACTIVE })
  status: DefaultStatus;
}


