/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Entity, Column, ManyToOne, JoinColumn } from 'typeorm';
import { BaseEntity } from '../../../shared/entity/base.entity';
import { Ride } from '../../rides/entities/ride.entity';
import { Account } from '../../account/entities/account.entity';

@Entity('ride_ratings')
export class RideRating extends BaseEntity {
  @Column({ type: 'uuid' })
  rideId: string;

  @Column({ type: 'uuid' })
  ratedByAccountId: string;

  @Column({ type: 'uuid' })
  ratedToAccountId: string;

  @Column({ type: 'decimal', precision: 2, scale: 1 })
  rating: number;

  @Column({ type: 'text', nullable: true })
  feedback: string;

  @ManyToOne(() => Ride, ride => ride.ratings)
  @JoinColumn({ name: 'rideId' })
  ride: Ride;

  @ManyToOne(() => Account, account => account.ratingsGiven)
  @JoinColumn({ name: 'ratedByAccountId' })
  ratedBy: Account;

  @ManyToOne(() => Account, account => account.ratingsReceived)
  @JoinColumn({ name: 'ratedToAccountId' })
  ratedTo: Account;
}
