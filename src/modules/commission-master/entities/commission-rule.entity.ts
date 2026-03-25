/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Column, Entity, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../shared/entity/base.entity';
import { CommissionType } from '../../../shared/enums/commission.enum';
import { DefaultStatus } from '../../../shared/enums/status.enum';
import { ServiceType } from 'src/modules/service-types/entities/service-type.entity';

@Entity('commission_rules')
export class CommissionRule extends BaseEntity {
  @Column({ unique: true })
  commissionId: string;

  @Column({ unique: true })
  serviceTypeId: string;

  @Column({ type: 'enum', enum: CommissionType })
  type: CommissionType;

  @Column({ type: 'decimal', precision: 10, scale: 2, default: 0 })
  value: number;

  @Column({ type: 'enum', enum: DefaultStatus, default: DefaultStatus.ACTIVE })
  status: DefaultStatus;

  @ManyToOne(() => ServiceType, serviceType => serviceType.commissionRules)
  serviceType: ServiceType;
}

