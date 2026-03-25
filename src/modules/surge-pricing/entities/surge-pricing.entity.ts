/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn, ManyToOne, JoinColumn, DeleteDateColumn } from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { Zone } from '../../zone/entities/zone.entity';
import { DemandLevel } from '../../../shared/enums/demand-level.enum';

export enum SurgeStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  SCHEDULED = 'SCHEDULED',
  EXPIRED = 'EXPIRED'
}

@Entity('surge_pricing')
export class SurgePricing {
  @ApiProperty({ description: 'Unique identifier for surge pricing' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ description: 'Location or zone name' })
  @Column({ type: 'varchar', length: 255 })
  location: string;

  @ApiProperty({ description: 'Price multiplier (1.2x, 2.5x, etc.)' })
  @Column({ type: 'decimal', precision: 3, scale: 1 })
  multiplier: number;

  @ApiProperty({ description: 'Surge start time' })
  @Column({ type: 'timestamp' })
  startTime: Date;

  @ApiProperty({ description: 'Surge end time' })
  @Column({ type: 'timestamp', nullable: true })
  endTime: Date | null;

  @ApiProperty({ description: 'Reason for surge pricing' })
  @Column({ type: 'varchar', length: 500 })
  reason: string;

  @ApiProperty({ description: 'Current status of surge pricing' })
  @Column({ type: 'enum', enum: SurgeStatus, default: SurgeStatus.ACTIVE })
  status: SurgeStatus;

  @ApiProperty({ description: 'Base price before surge' })
  @Column({ type: 'decimal', precision: 10, scale: 2 })
  basePrice: number;

  @ApiProperty({ description: 'Price after surge multiplier' })
  @Column({ type: 'decimal', precision: 10, scale: 2 })
  surgePrice: number;

  @ApiProperty({ description: 'Zone or area ID' })
  @Column({ type: 'uuid', nullable: true })
  zoneId: string | null;

  @ApiProperty({ description: 'Current demand level' })
  @Column({ type: 'enum', enum: DemandLevel, default: DemandLevel.NORMAL })
  demandLevel: DemandLevel;

  @ApiProperty({ description: 'Current multiplier based on demand' })
  @Column({ type: 'decimal', precision: 3, scale: 1, default: 1.0 })
  currentMultiplier: number;

  @ApiProperty({ description: 'Active rides count in zone' })
  @Column({ type: 'int', default: 0 })
  activeRides: number;

  @ApiProperty({ description: 'Available drivers count in zone' })
  @Column({ type: 'int', default: 0 })
  availableDrivers: number;

  @ApiProperty({ description: 'Demand to supply ratio' })
  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  demandSupplyRatio: number;

  @ApiProperty({ description: 'Is multiplier auto-calculated or manual' })
  @Column({ type: 'boolean', default: true })
  isAutoCalculated: boolean;

  @ApiProperty({ description: 'Manual multiplier override' })
  @Column({ type: 'decimal', precision: 3, scale: 1, nullable: true })
  manualMultiplier: number;

  @ApiProperty({ description: 'Peak hours multiplier' })
  @Column({ type: 'decimal', precision: 3, scale: 1, nullable: true })
  peakHoursMultiplier: number;

  @ApiProperty({ description: 'Weather trigger enabled' })
  @Column({ type: 'boolean', default: false })
  weatherTrigger: boolean;

  @ApiProperty({ description: 'Special event trigger enabled' })
  @Column({ type: 'boolean', default: false })
  specialEventTrigger: boolean;

  @ApiProperty({ description: 'Peak hours definition' })
  @Column({ type: 'jsonb', nullable: true })
  peakHoursDefinition: Record<string, any>;

  @ApiProperty({ description: 'High demand threshold ratio' })
  @Column({ type: 'decimal', precision: 5, scale: 2, nullable: true })
  highDemandThreshold: number;

  @ApiProperty({ description: 'Last updated timestamp' })
  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  lastUpdated: Date;

  @ApiProperty({ description: 'Soft delete flag' })
  @Column({ type: 'boolean', default: false })
  isDeleted: boolean;

  @ManyToOne(() => Zone, zone => zone.surgePricings)
  @JoinColumn({ name: 'zoneId' })
  zone: Zone;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;

  @DeleteDateColumn()
  deletedAt: Date | null;
}

