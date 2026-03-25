/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Driver } from '../drivers/entities/driver.entity';
import { Account } from '../account/entities/account.entity';
import { Ride } from '../rides/entities/ride.entity';
import { DriverActiveStatus } from '../../shared/enums/driver-active-status.enum';
import { RideStatus } from '../../shared/enums/ride-status.enum';
import { UserRoles } from '../../shared/enums/accouts.enum';
import { LiveDashboardGateway } from './live-dashboard.gateway';

@Injectable()
export class LiveDashboardService {
  constructor(
    @InjectRepository(Driver)
    private readonly driverRepository: Repository<Driver>,
    @InjectRepository(Account)
    private readonly accountRepository: Repository<Account>,
    @InjectRepository(Ride)
    private readonly rideRepository: Repository<Ride>,
    private readonly dashboardGateway: LiveDashboardGateway,
  ) { }

  @Cron(CronExpression.EVERY_5_SECONDS)
  async broadcastLiveStats() {
    const stats = await this.getLiveStats();
    this.dashboardGateway.broadcastStats(stats);
  }

  async getLiveStats() {
    const [activeDrivers, onlineUsers, todayRevenue, activeRides] = await Promise.all([
      this.getActiveDriversCount(),
      this.getOnlineUsersCount(),
      this.getTodayRevenue(),
      this.getActiveRidesCount(),
    ]);

    return {
      activeDrivers,
      onlineUsers,
      todayRevenue,
      activeRides,
      timestamp: new Date(),
    };
  }

  private async getActiveDriversCount(): Promise<number> {
    return this.driverRepository.count({
      where: { activeStatus: DriverActiveStatus.ONLINE },
    });
  }

  private async getOnlineUsersCount(): Promise<number> {
    return this.accountRepository.count({
      where: { roles: UserRoles.USER },
    });
  }

  private async getTodayRevenue(): Promise<number> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Sum commission from accepted/completed rides
    const earned = await this.rideRepository
      .createQueryBuilder('ride')
      .select('SUM(ride.commissionAmount)', 'total')
      .where('ride.status IN (:...statuses)', { 
        statuses: [RideStatus.ACCEPTED, RideStatus.IN_PROGRESS, RideStatus.COMPLETED] 
      })
      .andWhere('ride.acceptedAt >= :today', { today })
      .getRawOne();

    // Subtract commission from cancelled rides (refunded to driver)
    const refunded = await this.rideRepository
      .createQueryBuilder('ride')
      .select('SUM(ride.commissionAmount)', 'total')
      .where('ride.status = :status', { status: RideStatus.CANCELLED })
      .andWhere('ride.acceptedAt >= :today', { today })
      .andWhere('ride.cancelledAt >= :today', { today })
      .andWhere('ride.commissionAmount > 0', {})
      .getRawOne();

    const totalEarned = parseFloat(earned?.total || 0);
    const totalRefunded = parseFloat(refunded?.total || 0);

    return totalEarned - totalRefunded;
  }

  private async getActiveRidesCount(): Promise<number> {
    return this.rideRepository.count({
      where: { status: RideStatus.IN_PROGRESS },
    });
  }

  async getRecentWalletTransactions(limit: number = 10) {
    return this.rideRepository
      .createQueryBuilder('ride')
      .leftJoinAndSelect('ride.userAccount', 'user')
      .select([
        'ride.id',
        'ride.actualFare',
        'ride.completedAt',
        'user.id',
        'user.firstName',
        'user.lastName',
      ])
      .where('ride.status = :status', { status: RideStatus.COMPLETED })
      .orderBy('ride.completedAt', 'DESC')
      .limit(limit)
      .getMany();
  }

  async getRecentDriverStatusUpdates(limit: number = 10) {
    return this.driverRepository
      .createQueryBuilder('driver')
      .leftJoinAndSelect('driver.account', 'account')
      .leftJoin('driver_locations', 'location', 'location.accountId = driver.accountId AND location.isActive = true')
      .select([
        'driver.id',
        'driver.name',
        'driver.activeStatus',
        'driver.updatedAt',
        'account.id',
        'account.userId',
      ])
      .addSelect('location.latitude', 'latitude')
      .addSelect('location.longitude', 'longitude')
      .addSelect('location.accuracy', 'accuracy')
      .addSelect('location.lastUpdated', 'locationLastUpdated')
      .orderBy('driver.updatedAt', 'DESC')
      .limit(limit)
      .getRawMany();
  }

  async getRecentRideBookings(limit: number = 10) {
    return this.rideRepository
      .createQueryBuilder('ride')
      .leftJoinAndSelect('ride.userAccount', 'user')
      .leftJoinAndSelect('ride.driverAccount', 'driver')
      .select([
        'ride.id',
        'ride.rideId',
        'ride.estimatedFare',
        'ride.pickupLocation',
        'ride.dropoffLocation',
        'ride.status',
        'ride.createdAt',
        'user.firstName',
        'user.lastName',
        'driver.id',
      ])
      .orderBy('ride.createdAt', 'DESC')
      .limit(limit)
      .getMany();
  }

  notifyWalletTransaction(transaction: any) {
    this.dashboardGateway.broadcastWalletTransaction(transaction);
  }

  notifyDriverStatusChange(driverStatus: any) {
    this.dashboardGateway.broadcastDriverStatus(driverStatus);
  }

  notifyRideBooking(ride: any) {
    this.dashboardGateway.broadcastRideBooking(ride);
  }

  notifyRideStatusChange(rideStatus: any) {
    this.dashboardGateway.broadcastRideStatusChange(rideStatus);
  }

  notifyRideTimeout(rideTimeout: any) {
    this.dashboardGateway.broadcastRideTimeout(rideTimeout);
  }

  notifyRideCancellation(rideCancellation: any) {
    this.dashboardGateway.broadcastRideCancellation(rideCancellation);
  }
}
