/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Ride } from '../../rides/entities/ride.entity';
import { PaymentHistory } from '../../payment-history/entities/payment-history.entity';
import { RideStatus } from '../../../shared/enums/ride-status.enum';
import { WalletTransactionType } from '../../../shared/enums/wallet-transaction-type.enum';
import { ChartData, MultiDatasetChart, DashboardStats } from '../interfaces/visual-data.interface';



@Injectable()
export class VisualDataService {
  constructor(
    @InjectRepository(Ride)
    private readonly rideRepository: Repository<Ride>,
    @InjectRepository(PaymentHistory)
    private readonly paymentRepository: Repository<PaymentHistory>,
  ) {}

  async getRideChartData(startDate?: string, endDate?: string): Promise<ChartData> {
    const query = this.rideRepository.createQueryBuilder('ride');
    
    if (startDate && endDate) {
      query.where('ride.createdAt BETWEEN :startDate AND :endDate', {
        startDate,
        endDate
      });
    }

    const rides = await query.getMany();
    
    // Group by status
    const statusCounts = rides.reduce((acc, ride) => {
      acc[ride.status] = (acc[ride.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      labels: Object.keys(statusCounts),
      data: Object.values(statusCounts)
    };
  }

  async getWalletChartData(startDate?: string, endDate?: string): Promise<ChartData> {
    const query = this.paymentRepository.createQueryBuilder('payment');
    
    if (startDate && endDate) {
      query.where('payment.createdAt BETWEEN :startDate AND :endDate', {
        startDate,
        endDate
      });
    }

    const payments = await query.getMany();
    
    // Group by transaction type
    const typeCounts = payments.reduce((acc, payment) => {
      const type = payment.paymentType || 'UNKNOWN';
      acc[type] = (acc[type] || 0) + Number(payment.amount);
      return acc;
    }, {} as Record<string, number>);

    return {
      labels: Object.keys(typeCounts),
      data: Object.values(typeCounts)
    };
  }

  async getRevenueChartData(startDate?: string, endDate?: string): Promise<ChartData> {
    const query = this.rideRepository.createQueryBuilder('ride')
      .where('ride.status = :status', { status: RideStatus.COMPLETED });
    
    if (startDate && endDate) {
      query.andWhere('ride.completedAt BETWEEN :startDate AND :endDate', {
        startDate,
        endDate
      });
    }

    const rides = await query.getMany();
    
    // Group by day
    const dailyRevenue = rides.reduce((acc, ride) => {
      const date = ride.completedAt?.toISOString().split('T')[0] || 'Unknown';
      acc[date] = (acc[date] || 0) + Number(ride.actualFare || 0);
      return acc;
    }, {} as Record<string, number>);

    const sortedDates = Object.keys(dailyRevenue).sort();

    return {
      labels: sortedDates,
      data: sortedDates.map(date => dailyRevenue[date])
    };
  }

  async getDashboardStats(startDate?: string, endDate?: string): Promise<DashboardStats> {
    const rideQuery = this.rideRepository.createQueryBuilder('ride')
      .leftJoinAndSelect('ride.driverAccount', 'driver')
      .leftJoinAndSelect('driver.driver', 'driverDetail');
    
    const paymentQuery = this.paymentRepository.createQueryBuilder('payment')
      .where('payment.paymentType = :type', { type: 'DEPOSIT' });

    if (startDate && endDate) {
      rideQuery.where('ride.createdAt BETWEEN :startDate AND :endDate', {
        startDate,
        endDate
      });
      paymentQuery.andWhere('payment.createdAt BETWEEN :startDate AND :endDate', {
        startDate,
        endDate
      });
    }

    const [rides, recharges] = await Promise.all([
      rideQuery.getMany(),
      paymentQuery.getMany()
    ]);

    const completedRides = rides.filter(ride => ride.status === RideStatus.COMPLETED);
    const totalRevenue = completedRides.reduce((sum, ride) => sum + Number(ride.actualFare || 0), 0);
    const totalRecharges = recharges.reduce((sum, payment) => sum + Number(payment.amount || 0), 0);

    // Top drivers by earnings
    const driverEarnings = completedRides.reduce((acc, ride) => {
      if (ride.driverAccount?.driver) {
        const driverName = ride.driverAccount.driver.name || 'Unknown Driver';
        if (!acc[driverName]) {
          acc[driverName] = { rides: 0, earnings: 0 };
        }
        acc[driverName].rides += 1;
        acc[driverName].earnings += Number(ride.driverEarnings || 0);
      }
      return acc;
    }, {} as Record<string, { rides: number; earnings: number }>);

    const topDrivers = Object.entries(driverEarnings)
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.earnings - a.earnings)
      .slice(0, 5);

    // Recent activity
    const recentActivity = [
      ...rides.slice(-5).map(ride => ({
        type: 'ride',
        description: `Ride ${ride.rideId} - ${ride.status}`,
        timestamp: ride.createdAt.toISOString()
      })),
      ...recharges.slice(-5).map(payment => ({
        type: 'recharge',
        description: `Recharge $${payment.amount} - ${payment.paymentStatus}`,
        timestamp: payment.createdAt.toISOString()
      }))
    ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()).slice(0, 10);

    return {
      totalRides: rides.length,
      completedRides: completedRides.length,
      totalRevenue,
      totalRecharges,
      averageRideValue: completedRides.length > 0 ? Number((totalRevenue / completedRides.length).toFixed(2)) : 0,
      topDrivers,
      recentActivity
    };
  }

  async getMonthlyTrends(year: number): Promise<MultiDatasetChart> {
    const rides = await this.rideRepository.createQueryBuilder('ride')
      .where('EXTRACT(YEAR FROM ride.completedAt) = :year', { year })
      .andWhere('ride.status = :status', { status: RideStatus.COMPLETED })
      .getMany();

    const monthlyData = Array.from({ length: 12 }, (_, i) => {
      const month = i + 1;
      const monthRides = rides.filter(ride => 
        ride.completedAt && new Date(ride.completedAt).getMonth() + 1 === month
      );
      return {
        rides: monthRides.length,
        revenue: monthRides.reduce((sum, ride) => sum + Number(ride.actualFare || 0), 0)
      };
    });

    const monthNames = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
    ];

    return {
      labels: monthNames,
      datasets: [
        {
          label: 'Monthly Rides',
          data: monthlyData.map(d => d.rides)
        },
        {
          label: 'Monthly Revenue',
          data: monthlyData.map(d => d.revenue)
        }
      ]
    };
  }
}