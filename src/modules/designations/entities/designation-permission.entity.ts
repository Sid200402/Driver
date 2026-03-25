/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../shared/entity/base.entity';
import { Menu } from '../../account-perms/entities/menu.entity';
import { Permission } from '../../account-perms/entities/permission.entity';
import { Designation } from './designation.entity';

@Entity('designation_permissions')
export class DesignationPermission extends BaseEntity {
  @Column({ type: 'boolean', default: true })
  status: boolean;

  @Column({ type: 'uuid' })
  menuId: string;

  @Column({ type: 'uuid' })
  permissionId: string;

  @Column({ type: 'uuid' })
  designationId: string;

  @ManyToOne(() => Menu)
  @JoinColumn({ name: 'menuId' })
  menu: Menu;

  @ManyToOne(() => Permission)
  @JoinColumn({ name: 'permissionId' })
  permission: Permission;

  @ManyToOne(() => Designation)
  @JoinColumn({ name: 'designationId' })
  designation: Designation;
}
