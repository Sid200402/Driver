/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */6

import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
} from 'typeorm';
import { BaseEntity } from '../../../shared/entity/base.entity';
import { UserRoles } from '../../../shared/enums/accouts.enum';
import { UserStatus } from '../../../shared/enums/status.enum';
import { UserSegmentType } from '../../../shared/enums/promo-code.enum';

import { BankDetail } from '../../bank-details/entities/bank-detail.entity';
import { PaymentHistory } from '../../payment-history/entities/payment-history.entity';
import { StaffDetail } from '../../staff-details/entities/staff-detail.entity';
import { UserDetail } from '../../user-details/entities/user-detail.entity';
import { Wallet } from '../../wallet/entities/wallet.entity';
import { AccountPermission } from '../../account-perms/entities/account-perms.entity';
import { Ride } from '../../rides/entities/ride.entity';
import { LoginHistory } from '../../login-history/entities/login-history.entity';
import { PasswordHistory } from '../../password-history/entities/password-history.entity';
import { Driver } from '../../drivers/entities/driver.entity';
import { ApplicationMonitoring } from '../../application-monitoring/entities/application-monitoring.entity';
import { PromoRedemption } from '../../promo-code/entities/promo-redemption.entity';
import { RideRating } from '../../ride-ratings/entities/ride-rating.entity';

@Entity('accounts')
export class Account extends BaseEntity {
  @Column({ type: 'varchar', length: 255, unique: true, nullable: true })
  loginId: string;

  @Column({ type: 'varchar', length: 50, unique: true, nullable: true })
  userId: string;

  @Column({ type: 'varchar', length: 20, nullable: true })
  phoneNumber: string;

  @Column({ type: 'varchar', length: 255, unique: true, nullable: true })
  email: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  password: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  deviceId: string;

  @Column({ type: 'text', nullable: true })
  fcmToken: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  deviceFingerprint: string;

  @Column({
    type: 'enum',
    enum: UserRoles,
    default: UserRoles.USER,
  })
  roles: UserRoles;

  @Column({
    type: 'enum',
    enum: UserStatus,
    default: UserStatus.ACTIVE,
  })
  status: UserStatus;

  @Column({
    type: 'enum',
    enum: UserSegmentType,
    default: UserSegmentType.NEW_USER,
  })
  userSegment: UserSegmentType;

  @Column({type:'boolean', default: false})
  latest:boolean;

  @Column({ type: 'varchar', length: 500, nullable: true })
  deletionReason: string | null;

  @Column({ type: 'text', nullable: true })
  deletionNotes: string | null;

  @Column({ type: 'timestamp', nullable: true, default: () => 'CURRENT_TIMESTAMP' })
  deletionRequestedAt: Date | null;

  @Column({ type: 'uuid', nullable: true })
  deletedBy: string | null;

  @OneToMany(() => BankDetail, (bankDetail) => bankDetail.account)
  bankDetails: BankDetail[];

  @OneToMany(() => AccountPermission, (accountPermission) => accountPermission.account)
  accountPermissions: AccountPermission[];

  @OneToOne(() => UserDetail, (userDetail) => userDetail.account)
  userDetail: UserDetail;

  @OneToOne(() => StaffDetail, (staffDetail) => staffDetail.account)
  staffDetail: StaffDetail;

  @OneToOne(() => Wallet, (wallet) => wallet.account)
  wallet: Wallet;

  @OneToMany(() => PaymentHistory, (paymentHistory) => paymentHistory.account)
  paymentHistories: PaymentHistory[];

  @OneToMany(() => PaymentHistory, (paymentHistory) => paymentHistory.fromAccount)
  sentPayments: PaymentHistory[];

  @OneToMany(() => PaymentHistory, (paymentHistory) => paymentHistory.toAccount)
  receivedPayments: PaymentHistory[];

  @OneToMany(() => Ride, (ride) => ride.userAccount)
  userRides: Ride[];

  @OneToMany(() => Ride, (ride) => ride.driverAccount)
  driverRides: Ride[];

  @OneToMany(() => LoginHistory, (loginHistory) => loginHistory.account)
  loginHistories: LoginHistory[];

  @OneToMany(() => PasswordHistory, (passwordHistory) => passwordHistory.account)
  passwordHistories: PasswordHistory[];

  @OneToOne(() => Driver, (driver) => driver.account)
  driver: Driver;

  @OneToMany(() => ApplicationMonitoring, (application) => application.account)
  applications: ApplicationMonitoring[];

  @OneToMany(() => PromoRedemption, (redemption) => redemption.account)
  promoRedemptions: PromoRedemption[];

  @OneToMany(() => RideRating, rating => rating.ratedBy)
  ratingsGiven: RideRating[];

  @OneToMany(() => RideRating, rating => rating.ratedTo)
  ratingsReceived: RideRating[];
}


