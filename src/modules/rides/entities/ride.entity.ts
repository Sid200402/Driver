import {
  Column,
  Entity,
  ManyToOne,
  JoinColumn,
  OneToMany,
  Index,
  VersionColumn
} from 'typeorm';
import { BaseEntity } from '../../../shared/entity/base.entity';
import { RideRequestStatus, RideStatus } from '../../../shared/enums/ride-status.enum';
import { TripType } from '../../../shared/enums/trip-type.enum';
import { Account } from '../../account/entities/account.entity';
import { ServiceType } from '../../service-types/entities/service-type.entity';
import { VehicleType } from '../../vehicle-types/entities/vehicle-type.entity';
import { TransmissionType } from '../../transmission-type/entities/transmission-type.entity';
import { Zone } from '../../zone/entities/zone.entity';
import { PromoCode } from '../../promo-code/entities/promo-code.entity';
import { RideRating } from '../../ride-ratings/entities/ride-rating.entity';

@Entity('rides')
export class Ride extends BaseEntity {

  @Column({ type: 'varchar', length: 20, unique: true })
  rideId: string;

  @Index()
  @Column({ type: 'uuid' })
  userAccountId: string;

  @Index()
  @Column({ type: 'uuid', nullable: true })
  driverAccountId: string;

  @Column({ type: 'uuid' })
  serviceId: string;

  @Column({ type: 'uuid' })
  vehicleTypeId: string;

  @Column({ type: 'uuid' })
  transmissionTypeId: string;

  @Column({ type: 'enum', enum: TripType, nullable: true })
  tripType: TripType;

  @ManyToOne(() => ServiceType)
  @JoinColumn({ name: 'serviceId' })
  serviceType: ServiceType;

  @ManyToOne(() => VehicleType)
  @JoinColumn({ name: 'vehicleTypeId' })
  vehicleType: VehicleType;

  @ManyToOne(() => TransmissionType)
  @JoinColumn({ name: 'transmissionTypeId' })
  transmissionType: TransmissionType;

  @Index()
  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  scheduledAt: Date;

  @Column({ type: 'int', nullable: true })
  hours: number;

  @Column({ type: 'int', nullable: true })
  days: number;

  @Column({ type: 'int', nullable: true })
  dayHours: number;

  @Column({ type: 'int', nullable: true })
  nightHours: number;

  @Column()
  pickupLocation: string;

  @Column({ type: 'decimal', precision: 10, scale: 8 })
  pickupLatitude: number;

  @Column({ type: 'decimal', precision: 11, scale: 8 })
  pickupLongitude: number;

  @Column()
  dropoffLocation: string;

  @Column({ type: 'decimal', precision: 10, scale: 8 })
  dropoffLatitude: number;

  @Column({ type: 'decimal', precision: 11, scale: 8 })
  dropoffLongitude: number;

  @Column({ type: 'uuid', nullable: true })
  pickupZoneId: string;

  @Column({ type: 'uuid', nullable: true })
  dropoffZoneId: string;

  @ManyToOne(() => Zone)
  @JoinColumn({ name: 'pickupZoneId' })
  pickupZone: Zone;

  @ManyToOne(() => Zone)
  @JoinColumn({ name: 'dropoffZoneId' })
  dropoffZone: Zone;

  @Index()
  @Column({ type: 'enum', enum: RideStatus, default: RideStatus.REQUESTED })
  status: RideStatus;

  @Column({ type: 'timestamp', nullable: true })
  acceptedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  startedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  completedAt: Date;

  @Column({ type: 'timestamp', nullable: true })
  cancelledAt: Date;

  @Column({ type: 'varchar', length: 20, nullable: true })
  cancelledBy: string;

  @Column({ type: 'text', nullable: true })
  cancellationReason: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  estimatedFare: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  actualFare: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  commissionAmount: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  taxAmount: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  driverEarnings: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  discountAmount: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  cancellationFee: number;

  @Column({ type: 'boolean', default: false })
  cancellationFeeApplied: boolean;

  @Column({ default: false })
  isPaidToDriver: boolean;

  @Column({ type: 'timestamp', nullable: true })
  paidToDriverAt: Date;

  @Column({ type: 'varchar', length: 6, nullable: true })
  rideOtp: string;

  @Column({ type: 'boolean', default: false })
  rideOtpVerified: boolean;

  @Column({ type: 'varchar', length: 6, nullable: true })
  completionOtp: string;

  @Column({ type: 'boolean', default: false })
  keyChecked: boolean;

  @Column({ type: 'boolean', default: false })
  parseChecked: boolean;

  @Column({ type: 'boolean', default: false })
  parkedChecked: boolean;

  @Column({ type: 'boolean', default: false })
  phoneChecked: boolean;

  @Column({ type: 'boolean', default: false })
  etcChecked: boolean;

  @Column({ type: 'int', default: 0 })
  retryCount: number;

  @Column({ type: 'int', default: 0 })
  searchRetryCount: number;

  @Column({ type: 'int', nullable: true })
  maxRetries: number;

  @Column({ type: 'simple-array', nullable: true })
  notifiedDriverIds: string[];

  @Column({ type: 'timestamp', nullable: true })
  lastNotificationAt: Date;

  @Column({ type: 'boolean', default: false })
  isRatedByUser: boolean;

  @Column({ type: 'boolean', default: false })
  isRatedByDriver: boolean;

  @Column({ type: 'text', nullable: true })
  specialInstructions: string;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  distance: number;

  @Column({ type: 'int', nullable: true })
  duration: number;

  // Duration from driver location to pickup location (in minutes)
  @Column({ type: 'int', nullable: true })
  driverToPickupDuration: number;

  // Estimated arrival time at pickup location
  @Column({ type: 'timestamp', nullable: true })
  estimatedArrivalAt: Date;

  // Countdown end time for hourly/daily rides
  @Column({ type: 'timestamp', nullable: true })
  countdownEndTime: Date;

  @Column({ type: 'uuid', nullable: true })
  promoCodeId: string;

  @ManyToOne(() => PromoCode)
  @JoinColumn({ name: 'promoCodeId' })
  promoCode: PromoCode;

  @OneToMany(() => RideRating, rating => rating.ride)
  ratings: RideRating[];

  @ManyToOne(() => Account, account => account.userRides)
  @JoinColumn({ name: 'userAccountId' })
  userAccount: Account;

  @ManyToOne(() => Account, account => account.driverRides)
  @JoinColumn({ name: 'driverAccountId' })
  driverAccount: Account;

  @VersionColumn()
  version: number;
}
