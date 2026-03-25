/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CacheService } from '../../core/services/cache.service';
import { UserDetail } from '../user-details/entities/user-detail.entity';
import { Driver } from '../drivers/entities/driver.entity';
import { Ride } from '../rides/entities/ride.entity';
import { Notification } from '../notifications/entities/notification.entity';
import { Zone } from '../zone/entities/zone.entity';
import { GlobalParameter } from '../global-parameters/entities/global-parameter.entity';
import { DashboardOverviewDto } from './dto/dashboard-overview.dto';
import { QueryDashboardDto } from './dto/query-dashboard.dto';
import { CurrencyMigrationDto } from './dto/currency-migration.dto';
import { DriverActiveStatus } from '../../shared/enums/driver-active-status.enum';
import { NotificationStatus } from '../../shared/enums/notification.enum';
import { DefaultStatus } from '../../shared/enums/status.enum';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(UserDetail)
    private readonly userRepository: Repository<UserDetail>,
    @InjectRepository(Driver)
    private readonly driverRepository: Repository<Driver>,
    @InjectRepository(Ride)
    private readonly rideRepository: Repository<Ride>,
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
    @InjectRepository(Zone)
    private readonly zoneRepository: Repository<Zone>,
    @InjectRepository(GlobalParameter)
    private readonly globalParameterRepository: Repository<GlobalParameter>,
    private readonly cacheService: CacheService,
  ) {}

  async getAnalytics(query: QueryDashboardDto): Promise<any> {
    const { startDate, endDate } = query;
    const dateFilter = startDate && endDate ? 
      `r."createdAt" BETWEEN '${startDate}' AND '${endDate}'` : '1=1';

    const [metrics, revenue, serviceTypes, topDrivers, recentRides, funnel] = await Promise.all([
      this.getMetrics(dateFilter),
      this.getRevenueTrend(dateFilter),
      this.getServiceDistribution(),
      this.getTopDrivers(),
      this.getRecentRides(),
      this.getUserFunnel()
    ]);

    return { metrics, revenue, serviceTypes, topDrivers, recentRides, funnel };
  }

  private async getMetrics(dateFilter: string): Promise<any> {
    const result = await this.rideRepository.query(`
      WITH current_month AS (
        SELECT 
          (SELECT COUNT(*) FROM user_details) as "totalUsers",
          (SELECT COUNT(*) FROM drivers WHERE "activeStatus" = 'ONLINE') as "activeDrivers",
          COUNT(*) as "totalRides",
          COALESCE(SUM(r."commissionAmount"), 0) as revenue,
          COUNT(CASE WHEN r.status = 'REQUESTED' THEN 1 END) as "pendingRides",
          COUNT(CASE WHEN r.status = 'COMPLETED' AND DATE(r."completedAt") = CURRENT_DATE THEN 1 END) as "completedToday",
          COUNT(CASE WHEN r.status = 'CANCELLED' THEN 1 END) as cancelled,
          (SELECT COALESCE(SUM(balance), 0) FROM wallets) as "walletBalance"
        FROM rides r
      ),
      last_month AS (
        SELECT 
          (SELECT COUNT(*) FROM user_details WHERE "createdAt" < DATE_TRUNC('month', CURRENT_DATE)) as "totalUsers",
          COUNT(*) as "totalRides",
          COALESCE(SUM(r."commissionAmount"), 0) as revenue,
          COUNT(CASE WHEN r.status = 'REQUESTED' THEN 1 END) as "pendingRides",
          COUNT(CASE WHEN r.status = 'COMPLETED' THEN 1 END) as "completedToday",
          COUNT(CASE WHEN r.status = 'CANCELLED' THEN 1 END) as cancelled,
          (SELECT COALESCE(SUM(balance), 0) FROM wallets WHERE "createdAt" < DATE_TRUNC('month', CURRENT_DATE)) as "walletBalance"
        FROM rides r
        WHERE r."createdAt" >= DATE_TRUNC('month', CURRENT_DATE - INTERVAL '1 month')
          AND r."createdAt" < DATE_TRUNC('month', CURRENT_DATE)
      )
      SELECT 
        c.*,
        ROUND(CASE WHEN l."totalUsers" > 0 THEN ((c."totalUsers" - l."totalUsers")::decimal / l."totalUsers" * 100) ELSE 0 END, 1) as "totalUsersChange",
        ROUND(CASE WHEN l."totalRides" > 0 THEN ((c."totalRides" - l."totalRides")::decimal / l."totalRides" * 100) ELSE 0 END, 1) as "totalRidesChange",
        ROUND(CASE WHEN l.revenue > 0 THEN ((c.revenue - l.revenue) / l.revenue * 100) ELSE 0 END, 1) as "revenueChange",
        ROUND(CASE WHEN l."pendingRides" > 0 THEN ((c."pendingRides" - l."pendingRides")::decimal / l."pendingRides" * 100) ELSE 0 END, 1) as "pendingRidesChange",
        ROUND(CASE WHEN l."completedToday" > 0 THEN ((c."completedToday" - l."completedToday")::decimal / l."completedToday" * 100) ELSE 0 END, 1) as "completedTodayChange",
        ROUND(CASE WHEN l.cancelled > 0 THEN ((c.cancelled - l.cancelled)::decimal / l.cancelled * 100) ELSE 0 END, 1) as "cancelledChange",
        ROUND(CASE WHEN l."walletBalance" > 0 THEN ((c."walletBalance" - l."walletBalance") / l."walletBalance" * 100) ELSE 0 END, 1) as "walletBalanceChange"
      FROM current_month c, last_month l
    `);
    return result[0];
  }

  private async getRevenueTrend(dateFilter: string): Promise<any[]> {
    return this.rideRepository.query(`
      SELECT 
        TO_CHAR(DATE_TRUNC('month', r."createdAt"), 'Mon') as month,
        COALESCE(SUM(r."commissionAmount"), 0) as revenue,
        COUNT(*) as rides
      FROM rides r
      WHERE ${dateFilter} AND r.status = 'COMPLETED'
      GROUP BY DATE_TRUNC('month', r."createdAt")
      ORDER BY DATE_TRUNC('month', r."createdAt")
      LIMIT 6
    `);
  }

  private async getServiceDistribution(): Promise<any[]> {
    return this.rideRepository.query(`
      SELECT 
        st.name,
        COUNT(*) as count,
        ROUND(COUNT(*) * 100.0 / SUM(COUNT(*)) OVER(), 0) as percentage
      FROM rides r
      JOIN service_types st ON r."serviceId" = st.id
      GROUP BY st.name
    `);
  }

  private async getTopDrivers(): Promise<any[]> {
    return this.rideRepository.query(`
      SELECT 
        d.name,
        COALESCE(AVG(rr.rating), 0) as rating,
        COALESCE(SUM(r."driverEarnings"), 0) as earnings,
        COUNT(r.id) as rides
      FROM drivers d
      LEFT JOIN rides r ON r."driverAccountId" = d."accountId" AND r.status = 'COMPLETED'
      LEFT JOIN ride_ratings rr ON rr."rideId" = r.id
      GROUP BY d.id, d.name
      HAVING COUNT(r.id) > 0
      ORDER BY earnings DESC
      LIMIT 5
    `);
  }

  private async getRecentRides(): Promise<any[]> {
    return this.rideRepository.query(`
      SELECT 
        r."rideId",
        COALESCE(u."firstName" || ' ' || u."lastName", 'N/A') as "userName",
        COALESCE(d.name, 'N/A') as "driverName",
        r."actualFare" as amount,
        r.status
      FROM rides r
      LEFT JOIN user_details u ON r."userAccountId" = u."accountId"
      LEFT JOIN drivers d ON r."driverAccountId" = d."accountId"
      ORDER BY r."createdAt" DESC
      LIMIT 5
    `);
  }

  private async getUserFunnel(): Promise<any> {
    const result = await this.userRepository.query(`
      SELECT 
        (SELECT COUNT(*) FROM accounts WHERE roles = 'USER') as visitors,
        (SELECT COUNT(*) FROM user_details) as "signUps",
        (SELECT COUNT(*) FROM accounts WHERE roles = 'USER' AND status = 'ACTIVE') as verified,
        (SELECT COUNT(DISTINCT "userAccountId") FROM rides WHERE status = 'COMPLETED') as "activeUsers"
    `);
    const data = result[0];
    return {
      ...data,
      conversionRate: data.signUps > 0 ? Math.round((data.verified / data.signUps) * 100) : 0,
      activeRate: data.verified > 0 ? Math.round((data.activeUsers / data.verified) * 100) : 0
    };
  }

}


