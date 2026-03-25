/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 */

import { Entity, Column, CreateDateColumn, Index } from 'typeorm';
import { BaseEntity } from '../../../shared/entity/base.entity';

@Entity('staff_audit_logs')
export class StaffAuditLog extends BaseEntity {
  @Index()
  @Column({ type: 'uuid' })
  staffAccountId: string;

  @Column({ type: 'varchar', length: 50 })
  action: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'jsonb', nullable: true })
  oldData: any;

  @Column({ type: 'jsonb', nullable: true })
  newData: any;

  @Column({ type: 'uuid', nullable: true })
  performedBy: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  performedByName: string;

  @Column({ type: 'varchar', length: 50, nullable: true })
  ipAddress: string;

  @CreateDateColumn()
  timestamp: Date;
}
