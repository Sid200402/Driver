/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Column, Entity, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../shared/entity/base.entity';
import { ApplicationStatus } from '../../../shared/enums/application-status.enum';
import { RegistrationStep } from '../../../shared/enums/registration-step.enum';
import { Driver } from '../../drivers/entities/driver.entity';
import { Account } from '../../account/entities/account.entity';

@Entity('application_monitoring')
export class ApplicationMonitoring extends BaseEntity {
  @Column({ type: 'uuid' })
  driverId: string;

  @Column({ type: 'uuid' })
  accountId: string;

  @Column({
    type: 'enum',
    enum: ApplicationStatus,
    default: ApplicationStatus.PENDING,
  })
  status: ApplicationStatus;

  @Column({
    type: 'enum',
    enum: RegistrationStep,
    nullable: true,
  })
  registrationStep: RegistrationStep;

  @Column({ type: 'text', nullable: true })
  remarks: string;

  @Column({ type: 'varchar', nullable: true })
  reviewedBy: string;

  @Column({ type: 'timestamp', nullable: true })
  reviewedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  submittedAt: Date;

  @Column({ type: 'boolean', default: false })
  agreementAccepted: boolean;

  @Column({ type: 'timestamp', nullable: true })
  agreementAcceptedAt: Date;

  @Column({ type: 'varchar', nullable: true })
  agreementIpAddress: string;

  @Column({ type: 'boolean', default: false })
  basicDetailsApproved: boolean;

  @Column({ type: 'text', nullable: true })
  basicDetailsRejectionReason: string | null;

  @Column({ type: 'boolean', default: false })
  documentsApproved: boolean;

  @Column({ type: 'text', nullable: true })
  documentsRejectionReason: string | null;

  @Column({ type: 'boolean', default: false })
  experienceLicenseApproved: boolean;

  @Column({ type: 'text', nullable: true })
  experienceLicenseRejectionReason: string | null;

  @Column({ type: 'boolean', default: false })
  addressApproved: boolean;

  @Column({ type: 'text', nullable: true })
  addressRejectionReason: string | null;

  @Column({ type: 'boolean', default: false })
  selfieApproved: boolean;

  @Column({ type: 'text', nullable: true })
  selfieRejectionReason: string | null;

  @Column({ type: 'timestamp', nullable: true })
  resubmissionAllowedAt: Date;

  @Column({ type: 'int', default: 0 })
  resubmissionDays: number;

  @ManyToOne(() => Driver, (driver) => driver.applications, { onDelete: 'CASCADE' })
  driver: Driver;

  @ManyToOne(() => Account, (account) => account.applications, { onDelete: 'CASCADE' })
  account: Account;
}

