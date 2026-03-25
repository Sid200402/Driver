/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Column, Entity, ManyToOne } from 'typeorm';
import { BaseEntity } from '../../../shared/entity/base.entity';
import { DocumentType } from '../../../shared/enums/document-type.enum';
import { DocumentVerificationStatus } from '../../../shared/enums/document-verification-status.enum';
import { Driver } from './driver.entity';

@Entity('driver_documents')
export class DriverDocument extends BaseEntity {
    @Column({
        type: 'enum',
        enum: DocumentType,
    })
    documentType: DocumentType;

    @Column({ type: 'varchar', length: 255 })
    frontImageUrl: string;

    @Column({ type: 'varchar', length: 255 })
    backImageUrl: string;
    
    @Column({
        type: 'enum',
        enum: DocumentVerificationStatus,
        default: DocumentVerificationStatus.PENDING,
    })
    verificationStatus: DocumentVerificationStatus;

    @Column({ type: 'text', nullable: true })
    rejectionReason: string;

    @Column({ type: 'varchar', nullable: true })
    verifiedBy: string;

    @Column({ type: 'timestamp', nullable: true, default: () => 'CURRENT_TIMESTAMP' })
    verifiedAt: Date;

    @Column({ type: 'uuid' })
    driverId: string;

    @ManyToOne(() => Driver, (driver) => driver.documents, { onDelete: 'CASCADE' })
    driver: Driver;
}