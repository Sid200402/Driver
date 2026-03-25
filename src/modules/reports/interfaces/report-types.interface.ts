/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { BaseReportFilters } from './report.interface';
import { UserRoles } from '../../../shared/enums/accouts.enum';
import { WalletTransactionType } from '../../../shared/enums/wallet-transaction-type.enum';
import { RideStatus } from '../../../shared/enums/ride-status.enum';

// User Report Interfaces
export interface UserReportFilters extends BaseReportFilters {
  userRole?: UserRoles[];
  registrationDateRange?: boolean;
  activeUsersOnly?: boolean;
}

export interface UserReportData {
  userId: string;
  userName: string;
  email: string;
  phone: string;
  role: string;
  registrationDate: string;
  lastLoginDate: string;
  totalRides: number;
  totalSpent: number;
  status: string;
}

// Driver Report Interfaces
export interface DriverReportFilters extends BaseReportFilters {
  activeDriversOnly?: boolean;
  performanceMetrics?: boolean;
}

export interface DriverReportData {
  driverId: string;
  driverName: string;
  email: string;
  phone: string;
  licenseNumber: string;
  joinDate: string;
  totalRides: number;
  completedRides: number;
  cancelledRides: number;
  totalEarnings: number;
  averageRating: number;
  status: string;
}

// Revenue Report Interfaces
export interface RevenueReportFilters extends BaseReportFilters {
  includeCommissions?: boolean;
  includeTaxes?: boolean;
  groupBy?: 'day' | 'week' | 'month';
}

export interface RevenueReportData {
  date: string;
  totalRevenue: number;
  rideRevenue: number;
  commissionRevenue: number;
  taxRevenue: number;
  totalRides: number;
  averageRideValue: number;
}

// Tax Report Interfaces
export interface TaxReportFilters extends BaseReportFilters {
  taxType?: string[];
  rideId?: string;
  driverId?: string;
  location?: string;
}

export interface TaxReportData {
  rideId: string;
  driverId: string;
  driverName: string;
  userId: string;
  userName: string;
  taxType: string;
  taxAmount: number;
  taxPercentage: number;
  rideAmount: number;
  pickupLocation: string;
  dropLocation: string;
  rideDate: string;
}

// Recharge Report Interfaces
export interface RechargeReportFilters extends BaseReportFilters {
  accountId?: string;
  paymentMethod?: string[];
  amountRange?: {
    min?: number;
    max?: number;
  };
}

export interface RechargeReportData {
  transactionId: string;
  accountId: string;
  userName: string;
  userRole: string;
  amount: number;
  paymentMethod: string;
  paymentGateway: string;
  status: string;
  rechargeDate: string;
  referenceId: string;
}