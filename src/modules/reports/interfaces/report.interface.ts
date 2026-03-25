/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

export interface BaseReportFilters {
  dateFilter: 'today' | 'date' | 'dateRange';
  startDate?: string;
  endDate?: string;
  exportFormat: 'excel' | 'pdf';
}

export interface ReportGenerationInfo {
  name: string;
  role: string;
  timestamp: Date;
}

export interface CompanyReportSettings {
  companyName: string;
  companyAddress: string;
  reportDate: string;
  reportYear: string;
}

export interface CompanySettings {
  companyName: string;
  companyAddress: string;
  companyLogo?: string;
  contactInfo?: string;
}