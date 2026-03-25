/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 */

import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/entity/base.entity';
import { Ride } from './ride.entity';

@Entity('safety_checks')
export class SafetyCheck extends BaseEntity {
  @Column({ type: 'uuid' })
  rideId: string;

  @Column({ type: 'uuid' })
  userId: string;

  @Column({ type: 'text' })
  message: string;

  @Column({ type: 'json', nullable: true })
  options: string[];

  @Column({ type: 'text', nullable: true })
  reply: string;

  @Column({ type: 'boolean', default: false })
  isCustomReply: boolean;

  @Column({ type: 'timestamp', nullable: true })
  repliedAt: Date;

  @Column({ type: 'uuid' })
  sentBy: string;

  @ManyToOne(() => Ride)
  @JoinColumn({ name: 'rideId' })
  ride: Ride;
}
