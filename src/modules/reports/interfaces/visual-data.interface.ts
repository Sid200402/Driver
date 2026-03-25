/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

export interface ChartData {
  labels: string[];
  data: number[];
}

export interface MultiDatasetChart {
  labels: string[];
  datasets: {
    label: string;
    data: number[];
  }[];
}

export interface DashboardStats {
  totalRides: number;
  completedRides: number;
  totalRevenue: number;
  totalRecharges: number;
  averageRideValue: number;
  topDrivers: Array<{ name: string; rides: number; earnings: number }>;
  recentActivity: Array<{ type: string; description: string; timestamp: string }>;
}