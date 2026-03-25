/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Entity, Column, PrimaryGeneratedColumn, CreateDateColumn, Index } from 'typeorm';

@Entity('ride_location_history')
@Index(['rideId', 'timestamp'])
@Index(['driverId', 'timestamp'])
export class RideLocationHistory {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'ride_id' })
  @Index()
  rideId: string;

  @Column({ name: 'driver_id' })
  driverId: string;

  @Column('decimal', { precision: 10, scale: 7 })
  latitude: number;

  @Column('decimal', { precision: 10, scale: 7 })
  longitude: number;

  @Column('decimal', { precision: 5, scale: 2, nullable: true })
  speed: number;

  @Column('decimal', { precision: 5, scale: 2, nullable: true })
  bearing: number;

  @Column('decimal', { precision: 5, scale: 2, nullable: true })
  accuracy: number;

  @CreateDateColumn({ name: 'timestamp' })
  timestamp: Date;
}
