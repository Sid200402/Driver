/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Column, Entity, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../shared/entity/base.entity';
import { DefaultStatus } from '../../../shared/enums/status.enum';
import { StaffDetail } from '../../staff-details/entities/staff-detail.entity';
import { DesignationPermission } from './designation-permission.entity';

@Entity('designations')
export class Designation extends BaseEntity {
  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'int', default: 0 })
  priority: number;

  @Column({ type: 'enum', enum: DefaultStatus, default: DefaultStatus.PENDING })
  status: DefaultStatus;



  @OneToMany(() => StaffDetail, (staffDetail) => staffDetail.designation)
  staffDetails: StaffDetail[];

  @OneToMany(() => DesignationPermission, (designationPermission) => designationPermission.designation)
  designationPermissions: DesignationPermission[];
}


