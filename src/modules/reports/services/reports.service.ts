/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import * as ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import { RideReportService } from '../../rides/services/ride-report.service';
import { WalletReportService } from '../../wallet/wallet-report.service';
import { VisualDataService } from './visual-data.service';
import { Account } from '../../account/entities/account.entity';
import { Ride } from '../../rides/entities/ride.entity';
import { PaymentHistory } from '../../payment-history/entities/payment-history.entity';
import { TaxMaster } from '../../tax-master/entities/tax-master.entity';
import { Setting } from '../../settings/entities/setting.entity';
import { GlobalParametersService } from '../../global-parameters/global-parameters.service';
import { UserRoles } from '../../../shared/enums/accouts.enum';
import { RideStatus } from '../../../shared/enums/ride-status.enum';
import { WalletTransactionType } from '../../../shared/enums/wallet-transaction-type.enum';
import { UserStatus } from '../../../shared/enums/status.enum';
import { format } from 'date-fns-tz';
import {
  UserReportFilters, UserReportData,
  DriverReportFilters, DriverReportData,
  RevenueReportFilters, RevenueReportData,
  TaxReportFilters, TaxReportData,
  RechargeReportFilters, RechargeReportData
} from '../interfaces/report-types.interface';
import { BaseReportFilters, CompanyReportSettings } from '../interfaces/report.interface';

@Injectable()
export class ReportsService {
  constructor(
    private readonly rideReportService: RideReportService,
    private readonly walletReportService: WalletReportService,
    private readonly visualDataService: VisualDataService,
    @InjectRepository(Account)
    private readonly accountRepository: Repository<Account>,
    @InjectRepository(Ride)
    private readonly rideRepository: Repository<Ride>,
    @InjectRepository(PaymentHistory)
    private readonly paymentRepository: Repository<PaymentHistory>,
    @InjectRepository(TaxMaster)
    private readonly taxMasterRepository: Repository<TaxMaster>,
    @InjectRepository(Setting)
    private readonly settingRepository: Repository<Setting>,
    private readonly globalParametersService: GlobalParametersService,
  ) {}

  async generateRideReport(
    filters: any,
    generatedBy: string,
    userRole: UserRoles
  ): Promise<Buffer> {
    return await this.rideReportService.generateRideReport(filters, generatedBy, userRole);
  }

  async generateWalletReport(
    filters: any,
    generatedBy: string,
    userRole: UserRoles
  ): Promise<Buffer> {
    return await this.walletReportService.generateWalletReport(filters, generatedBy, userRole);
  }

  async generateUserReport(
    filters: UserReportFilters,
    generatedBy: string,
    userRole: UserRoles,
    format: 'excel' | 'pdf' = 'excel'
  ): Promise<Buffer> {
    const companySettings = await this.getCompanySettings();
    
    const query = this.accountRepository.createQueryBuilder('account')
      .leftJoinAndSelect('account.userDetail', 'userDetail')
      .leftJoinAndSelect('account.userRides', 'rides')
      .leftJoinAndSelect('account.loginHistories', 'loginHistory')
      .where('account.roles IN (:...roles)', { roles: filters.userRole || [UserRoles.USER] });

    if (filters.startDate && filters.endDate) {
      query.andWhere('account.createdAt BETWEEN :startDate AND :endDate', {
        startDate: filters.startDate,
        endDate: filters.endDate
      });
    }

    if (filters.activeUsersOnly) {
      query.andWhere('account.status = :status', { status: UserStatus.ACTIVE });
    }

    const accounts = await query.getMany();
    const reportData: UserReportData[] = accounts.map(account => ({
      userId: account.userId || account.id,
      userName: account.userDetail?.firstName + ' ' + account.userDetail?.lastName || 'N/A',
      email: account.email || 'N/A',
      phone: account.phoneNumber || 'N/A',
      role: account.roles,
      registrationDate: account.createdAt.toISOString().split('T')[0],
      lastLoginDate: account.loginHistories?.[0]?.createdAt?.toISOString().split('T')[0] || 'Never',
      totalRides: account.userRides?.length || 0,
      totalSpent: account.userRides?.reduce((sum, ride) => sum + Number(ride.actualFare || 0), 0) || 0,
      status: account.status
    }));

    const generatedByUser = await this.accountRepository.findOne({
      where: { id: generatedBy },
      relations: ['userDetail', 'staffDetail']
    });

    const generatedByInfo = {
      name: this.getUserName(generatedByUser),
      role: userRole || 'ADMIN',
      timestamp: new Date()
    };

    return format === 'pdf' 
      ? await this.generateUserPDFReport(reportData, filters, generatedByInfo, companySettings)
      : await this.generateUserExcelReport(reportData, filters, generatedByInfo, companySettings);
  }

  async generateDriverReport(
    filters: DriverReportFilters,
    generatedBy: string,
    userRole: UserRoles,
    format: 'excel' | 'pdf' = 'excel'
  ): Promise<Buffer> {
    const companySettings = await this.getCompanySettings();
    
    const query = this.accountRepository.createQueryBuilder('account')
      .leftJoinAndSelect('account.driver', 'driver')
      .leftJoinAndSelect('driver.license', 'license')
      .leftJoinAndSelect('account.driverRides', 'rides')
      .leftJoinAndSelect('account.ratingsReceived', 'ratings')
      .where('account.roles = :role', { role: UserRoles.DRIVER });

    if (filters.startDate && filters.endDate) {
      query.andWhere('account.createdAt BETWEEN :startDate AND :endDate', {
        startDate: filters.startDate,
        endDate: filters.endDate
      });
    }

    if (filters.activeDriversOnly) {
      query.andWhere('account.status = :status', { status: UserStatus.ACTIVE });
    }

    const drivers = await query.getMany();
    const reportData: DriverReportData[] = drivers.map(driver => {
      const completedRides = driver.driverRides?.filter(ride => ride.status === RideStatus.COMPLETED) || [];
      const cancelledRides = driver.driverRides?.filter(ride => ride.status === RideStatus.CANCELLED) || [];
      const avgRating = driver.ratingsReceived?.reduce((sum, rating) => sum + rating.rating, 0) / (driver.ratingsReceived?.length || 1) || 0;
      
      return {
        driverId: driver.userId || driver.id,
        driverName: driver.driver?.name || 'N/A',
        email: driver.email || 'N/A',
        phone: driver.phoneNumber || 'N/A',
        licenseNumber: driver.driver?.license?.drivingLicNo || 'N/A',
        joinDate: driver.createdAt.toISOString().split('T')[0],
        totalRides: driver.driverRides?.length || 0,
        completedRides: completedRides.length,
        cancelledRides: cancelledRides.length,
        totalEarnings: completedRides.reduce((sum, ride) => sum + Number(ride.driverEarnings || 0), 0),
        averageRating: Number(avgRating.toFixed(2)),
        status: driver.status
      };
    });

    const generatedByUser = await this.accountRepository.findOne({
      where: { id: generatedBy },
      relations: ['userDetail', 'staffDetail']
    });

    const generatedByInfo = {
      name: this.getUserName(generatedByUser),
      role: userRole || 'ADMIN',
      timestamp: new Date()
    };

    return format === 'pdf'
      ? await this.generateDriverPDFReport(reportData, filters, generatedByInfo, companySettings)
      : await this.generateDriverExcelReport(reportData, filters, generatedByInfo, companySettings);
  }

  async generateRevenueReport(
    filters: RevenueReportFilters,
    generatedBy: string,
    userRole: UserRoles,
    format: 'excel' | 'pdf' = 'excel'
  ): Promise<Buffer> {
    const companySettings = await this.getCompanySettings();
    
    const query = this.rideRepository.createQueryBuilder('ride')
      .where('ride.status = :status', { status: RideStatus.COMPLETED });

    if (filters.startDate && filters.endDate) {
      query.andWhere('ride.completedAt BETWEEN :startDate AND :endDate', {
        startDate: filters.startDate,
        endDate: filters.endDate
      });
    }

    const rides = await query.getMany();
    const groupedData = this.groupRevenueData(rides, filters.groupBy || 'day');
    
    const generatedByUser = await this.accountRepository.findOne({
      where: { id: generatedBy },
      relations: ['userDetail', 'staffDetail']
    });

    const generatedByInfo = {
      name: this.getUserName(generatedByUser),
      role: userRole || 'ADMIN',
      timestamp: new Date()
    };
    
    return format === 'pdf'
      ? await this.generateRevenuePDFReport(groupedData, filters, generatedByInfo, companySettings)
      : await this.generateRevenueExcelReport(groupedData, filters, generatedByInfo, companySettings);
  }

  async generateTaxReport(
    filters: TaxReportFilters,
    generatedBy: string,
    userRole: UserRoles,
    format: 'excel' | 'pdf' = 'excel'
  ): Promise<Buffer> {
    const query = this.rideRepository.createQueryBuilder('ride')
      .leftJoinAndSelect('ride.userAccount', 'user')
      .leftJoinAndSelect('ride.driverAccount', 'driver')
      .leftJoinAndSelect('user.userDetail', 'userDetail')
      .leftJoinAndSelect('driver.driver', 'driverDetail')
      .where('ride.taxAmount > 0');

    if (filters.startDate && filters.endDate) {
      query.andWhere('ride.completedAt BETWEEN :startDate AND :endDate', {
        startDate: filters.startDate,
        endDate: filters.endDate
      });
    }

    if (filters.rideId) {
      query.andWhere('ride.rideId = :rideId', { rideId: filters.rideId });
    }

    if (filters.driverId) {
      query.andWhere('driver.userId = :driverId', { driverId: filters.driverId });
    }

    const rides = await query.getMany();
    const reportData: TaxReportData[] = rides.map(ride => ({
      rideId: ride.rideId,
      driverId: ride.driverAccount?.userId || 'N/A',
      driverName: ride.driverAccount?.driver?.name || 'N/A',
      userId: ride.userAccount?.userId || 'N/A',
      userName: ride.userAccount?.userDetail?.firstName + ' ' + ride.userAccount?.userDetail?.lastName || 'N/A',
      taxType: 'Service Tax',
      taxAmount: Number(ride.taxAmount || 0),
      taxPercentage: ride.actualFare ? Number(((ride.taxAmount / ride.actualFare) * 100).toFixed(2)) : 0,
      rideAmount: Number(ride.actualFare || 0),
      pickupLocation: ride.pickupLocation,
      dropLocation: ride.dropoffLocation,
      rideDate: ride.completedAt?.toISOString().split('T')[0] || 'N/A'
    }));

    return format === 'pdf'
      ? await this.generateTaxPDFReport(reportData, filters, generatedBy)
      : await this.generateTaxExcelReport(reportData, filters, generatedBy);
  }

  async generateRechargeReport(
    filters: RechargeReportFilters,
    generatedBy: string,
    userRole: UserRoles,
    format: 'excel' | 'pdf' = 'excel'
  ): Promise<Buffer> {
    const query = this.paymentRepository.createQueryBuilder('payment')
      .leftJoinAndSelect('payment.account', 'account')
      .leftJoinAndSelect('account.userDetail', 'userDetail')
      .where('payment.paymentType = :type', { type: 'DEPOSIT' });

    if (filters.startDate && filters.endDate) {
      query.andWhere('payment.createdAt BETWEEN :startDate AND :endDate', {
        startDate: filters.startDate,
        endDate: filters.endDate
      });
    }

    if (filters.accountId) {
      query.andWhere('account.userId = :accountId', { accountId: filters.accountId });
    }

    if (filters.paymentMethod?.length) {
      query.andWhere('payment.paymentMethod IN (:...methods)', { methods: filters.paymentMethod });
    }

    if (filters.amountRange) {
      if (filters.amountRange.min) {
        query.andWhere('payment.amount >= :minAmount', { minAmount: filters.amountRange.min });
      }
      if (filters.amountRange.max) {
        query.andWhere('payment.amount <= :maxAmount', { maxAmount: filters.amountRange.max });
      }
    }

    const payments = await query.getMany();
    const reportData: RechargeReportData[] = payments.map(payment => ({
      transactionId: payment.transactionId || payment.id,
      accountId: payment.account?.userId || 'N/A',
      userName: payment.account?.userDetail?.firstName + ' ' + payment.account?.userDetail?.lastName || 'N/A',
      userRole: payment.account?.roles || 'N/A',
      amount: Number(payment.amount || 0),
      paymentMethod: payment.paymentMethod || 'N/A',
      paymentGateway: payment.gatewayName || 'N/A',
      status: payment.paymentStatus || 'N/A',
      rechargeDate: payment.createdAt.toISOString().split('T')[0],
      referenceId: payment.referenceNumber || 'N/A'
    }));

    return format === 'pdf'
      ? await this.generateRechargePDFReport(reportData, filters, generatedBy)
      : await this.generateRechargeExcelReport(reportData, filters, generatedBy);
  }

  private groupRevenueData(rides: Ride[], groupBy: 'day' | 'week' | 'month'): RevenueReportData[] {
    const grouped = new Map<string, {
      totalRevenue: number;
      rideRevenue: number;
      commissionRevenue: number;
      taxRevenue: number;
      totalRides: number;
    }>();

    rides.forEach(ride => {
      let key: string;
      const date = new Date(ride.completedAt);
      
      switch (groupBy) {
        case 'week':
          const weekStart = new Date(date.setDate(date.getDate() - date.getDay()));
          key = weekStart.toISOString().split('T')[0];
          break;
        case 'month':
          key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
          break;
        default:
          key = date.toISOString().split('T')[0];
      }

      if (!grouped.has(key)) {
        grouped.set(key, {
          totalRevenue: 0,
          rideRevenue: 0,
          commissionRevenue: 0,
          taxRevenue: 0,
          totalRides: 0
        });
      }

      const data = grouped.get(key)!;
      const fare = Number(ride.actualFare || 0);
      const commission = Number(ride.commissionAmount || 0);
      const tax = Number(ride.taxAmount || 0);

      data.rideRevenue += fare;
      data.commissionRevenue += commission;
      data.taxRevenue += tax;
      data.totalRevenue += fare + commission + tax;
      data.totalRides += 1;
    });

    return Array.from(grouped.entries()).map(([date, data]) => ({
      date,
      ...data,
      averageRideValue: data.totalRides > 0 ? Number((data.rideRevenue / data.totalRides).toFixed(2)) : 0
    }));
  }

  private async generateUserExcelReport(data: UserReportData[], filters: UserReportFilters, generatedByInfo: any, companySettings: any): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('User Report');
    
    // Company header with styling
    worksheet.mergeCells('A1:J1');
    const titleCell = worksheet.getCell('A1');
    titleCell.value = companySettings.companyName;
    titleCell.font = { size: 18, bold: true, color: { argb: 'FF2E86AB' } };
    titleCell.alignment = { horizontal: 'center' };
    titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF0F8FF' } };

    worksheet.mergeCells('A2:J2');
    const addressCell = worksheet.getCell('A2');
    addressCell.value = companySettings.companyAddress;
    addressCell.font = { size: 12 };
    addressCell.alignment = { horizontal: 'center' };

    worksheet.mergeCells('A3:J3');
    const websiteCell = worksheet.getCell('A3');
    websiteCell.value = companySettings.companyWebsite;
    websiteCell.font = { size: 10, color: { argb: 'FF0066CC' } };
    websiteCell.alignment = { horizontal: 'center' };

    worksheet.mergeCells('A4:J4');
    const reportDateCell = worksheet.getCell('A4');
    reportDateCell.value = `Report Generated: ${companySettings.reportDate}`;
    reportDateCell.font = { size: 10 };
    reportDateCell.alignment = { horizontal: 'center' };

    // Add filter info
    worksheet.mergeCells('A5:J5');
    const filterCell = worksheet.getCell('A5');
    let filterText = `Filter: Users`;
    if (filters.startDate && filters.endDate) {
      filterText += ` | Date Range: ${filters.startDate} to ${filters.endDate}`;
    }
    if (filters.activeUsersOnly) {
      filterText += ` | Active Users Only`;
    }
    filterCell.value = filterText;
    filterCell.font = { size: 10, italic: true };
    filterCell.alignment = { horizontal: 'center' };

    worksheet.addRow([]);
    
    worksheet.columns = [
      { header: 'User ID', key: 'userId', width: 15 },
      { header: 'Name', key: 'userName', width: 20 },
      { header: 'Email', key: 'email', width: 25 },
      { header: 'Phone', key: 'phone', width: 15 },
      { header: 'Role', key: 'role', width: 12 },
      { header: 'Registration Date', key: 'registrationDate', width: 18 },
      { header: 'Last Login', key: 'lastLoginDate', width: 15 },
      { header: 'Total Rides', key: 'totalRides', width: 12 },
      { header: 'Total Spent (Rs)', key: 'totalSpent', width: 15 },
      { header: 'Status', key: 'status', width: 12 }
    ];

    // Add colored headers (row 7)
    const headerRow = worksheet.addRow([
      'User ID', 'Name', 'Email', 'Phone', 'Role', 'Registration Date', 'Last Login', 'Total Rides', 'Total Spent (Rs)', 'Status'
    ]);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4472C4' } };
    headerRow.alignment = { horizontal: 'center' };

    // Add data with status color coding
    data.forEach(user => {
      const row = worksheet.addRow([
        user.userId, user.userName, user.email, user.phone, user.role,
        user.registrationDate, user.lastLoginDate, user.totalRides, user.totalSpent, user.status
      ]);
      
      // Color code status cell
      const statusCell = row.getCell(10);
      switch (user.status) {
        case 'ACTIVE':
          statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF90EE90' } };
          statusCell.font = { color: { argb: 'FF006400' } };
          break;
        case 'INACTIVE':
          statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFA0A0' } };
          statusCell.font = { color: { argb: 'FF8B0000' } };
          break;
        case 'SUSPENDED':
          statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFF99' } };
          statusCell.font = { color: { argb: 'FFFF8C00' } };
          break;
      }
    });

    // Add summary
    const summaryRowIndex = worksheet.rowCount + 2;
    worksheet.mergeCells(`A${summaryRowIndex}:J${summaryRowIndex}`);
    const summaryCell = worksheet.getCell(`A${summaryRowIndex}`);
    const totalSpent = data.reduce((sum, user) => sum + user.totalSpent, 0);
    summaryCell.value = `Total Users: ${data.length} | Total Spent: Rs${totalSpent.toFixed(2)}`;
    summaryCell.font = { bold: true };
    summaryCell.alignment = { horizontal: 'center' };

    // Add generated by info
    const generatedByRowIndex = worksheet.rowCount + 2;
    worksheet.mergeCells(`A${generatedByRowIndex}:J${generatedByRowIndex}`);
    const generatedByCell = worksheet.getCell(`A${generatedByRowIndex}`);
    generatedByCell.value = `Generated by: ${generatedByInfo.name} (${generatedByInfo.role}) at ${format(generatedByInfo.timestamp, 'dd/MM/yyyy HH:mm:ss')}`;
    generatedByCell.font = { size: 10, italic: true };
    generatedByCell.alignment = { horizontal: 'center' };

    // Style the worksheet
    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber > 6) { // Data rows
        row.eachCell((cell) => {
          cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
          };
        });
      }
    });

    return (await workbook.xlsx.writeBuffer()) as unknown as Buffer;
  }

  private async generateUserPDFReport(data: UserReportData[], filters: UserReportFilters, generatedByInfo: any, companySettings: any): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 30, size: 'A4' });
      const chunks: Buffer[] = [];

      doc.on('data', chunk => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // Header
      doc.fontSize(18).font('Helvetica-Bold').text('HelloDriver', { align: 'center' });
      doc.fontSize(12).font('Helvetica').text('User Report', { align: 'center' });
      doc.fontSize(10).text(`Generated: ${new Date().toLocaleString()}`, { align: 'center' });
      doc.moveDown(2);

      // Table setup
      const startY = doc.y;
      const rowHeight = 20;
      const colWidths = [80, 100, 120, 80, 60, 80, 70, 60, 80, 60];
      const headers = ['User ID', 'Name', 'Email', 'Phone', 'Role', 'Reg Date', 'Last Login', 'Rides', 'Spent (₹)', 'Status'];
      
      let currentX = 30;
      doc.fontSize(8).font('Helvetica-Bold');
      
      // Draw header row
      headers.forEach((header, i) => {
        doc.rect(currentX, startY, colWidths[i], rowHeight).stroke();
        doc.text(header, currentX + 2, startY + 5, { width: colWidths[i] - 4, align: 'center' });
        currentX += colWidths[i];
      });

      // Draw data rows
      doc.font('Helvetica').fontSize(7);
      let currentY = startY + rowHeight;
      
      data.forEach((user) => {
        // Check if we need a new page
        if (currentY > 700) {
          doc.addPage();
          currentY = 50;
        }

        currentX = 30;
        const rowData = [
          user.userId.length > 12 ? user.userId.substring(0, 12) + '...' : user.userId,
          user.userName.length > 15 ? user.userName.substring(0, 15) + '...' : user.userName,
          user.email.length > 18 ? user.email.substring(0, 18) + '...' : user.email,
          user.phone.length > 12 ? user.phone.substring(0, 12) + '...' : user.phone,
          user.role,
          user.registrationDate,
          user.lastLoginDate,
          user.totalRides.toString(),
          `Rs${user.totalSpent}`,
          user.status
        ];

        rowData.forEach((data, i) => {
          doc.rect(currentX, currentY, colWidths[i], rowHeight).stroke();
          doc.text(String(data), currentX + 2, currentY + 5, { width: colWidths[i] - 4, align: 'left' });
          currentX += colWidths[i];
        });

        currentY += rowHeight;
      });

      // Summary
      doc.moveDown(2);
      doc.fontSize(10).font('Helvetica-Bold');
      const totalSpent = data.reduce((sum, user) => sum + user.totalSpent, 0);
      doc.text(`Total Users: ${data.length} | Total Spent: Rs${totalSpent.toFixed(2)}`, { align: 'center' });

      // Generated by
      doc.moveDown(1);
      doc.fontSize(8).font('Helvetica-Oblique');
      doc.text(`Generated by: ${generatedByInfo.name} (${generatedByInfo.role}) at ${companySettings.reportDate}`, { align: 'center' });

      doc.end();
    });
  }

  private async generateDriverExcelReport(data: DriverReportData[], filters: DriverReportFilters, generatedByInfo: any, companySettings: any): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Driver Report');
    
    // Company header with styling
    worksheet.mergeCells('A1:L1');
    const titleCell = worksheet.getCell('A1');
    titleCell.value = companySettings.companyName;
    titleCell.font = { size: 18, bold: true, color: { argb: 'FF2E86AB' } };
    titleCell.alignment = { horizontal: 'center' };
    titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF0F8FF' } };

    worksheet.mergeCells('A2:L2');
    const addressCell = worksheet.getCell('A2');
    addressCell.value = companySettings.companyAddress;
    addressCell.font = { size: 12 };
    addressCell.alignment = { horizontal: 'center' };

    worksheet.mergeCells('A3:L3');
    const websiteCell = worksheet.getCell('A3');
    websiteCell.value = companySettings.companyWebsite;
    websiteCell.font = { size: 10, color: { argb: 'FF0066CC' } };
    websiteCell.alignment = { horizontal: 'center' };

    worksheet.mergeCells('A4:L4');
    const reportDateCell = worksheet.getCell('A4');
    reportDateCell.value = `Report Generated: ${companySettings.reportDate}`;
    reportDateCell.font = { size: 10 };
    reportDateCell.alignment = { horizontal: 'center' };

    // Add filter info
    worksheet.mergeCells('A5:L5');
    const filterCell = worksheet.getCell('A5');
    let filterText = `Filter: Drivers`;
    if (filters.startDate && filters.endDate) {
      filterText += ` | Date Range: ${filters.startDate} to ${filters.endDate}`;
    }
    if (filters.activeDriversOnly) {
      filterText += ` | Active Drivers Only`;
    }
    filterCell.value = filterText;
    filterCell.font = { size: 10, italic: true };
    filterCell.alignment = { horizontal: 'center' };

    worksheet.addRow([]);
    
    worksheet.columns = [
      { header: 'Driver ID', key: 'driverId', width: 15 },
      { header: 'Name', key: 'driverName', width: 20 },
      { header: 'Email', key: 'email', width: 25 },
      { header: 'Phone', key: 'phone', width: 15 },
      { header: 'License', key: 'licenseNumber', width: 15 },
      { header: 'Join Date', key: 'joinDate', width: 15 },
      { header: 'Total Rides', key: 'totalRides', width: 12 },
      { header: 'Completed', key: 'completedRides', width: 12 },
      { header: 'Cancelled', key: 'cancelledRides', width: 12 },
      { header: 'Earnings (Rs)', key: 'totalEarnings', width: 15 },
      { header: 'Rating', key: 'averageRating', width: 10 },
      { header: 'Status', key: 'status', width: 12 }
    ];

    // Add colored headers (row 7)
    const headerRow = worksheet.addRow([
      'Driver ID', 'Name', 'Email', 'Phone', 'License', 'Join Date', 'Total Rides', 'Completed', 'Cancelled', 'Earnings (Rs)', 'Rating', 'Status'
    ]);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4472C4' } };
    headerRow.alignment = { horizontal: 'center' };

    // Add data with status color coding
    data.forEach(driver => {
      const row = worksheet.addRow([
        driver.driverId, driver.driverName, driver.email, driver.phone, driver.licenseNumber,
        driver.joinDate, driver.totalRides, driver.completedRides, driver.cancelledRides,
        driver.totalEarnings, driver.averageRating, driver.status
      ]);
      
      // Color code status cell
      const statusCell = row.getCell(12);
      switch (driver.status) {
        case 'ACTIVE':
          statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF90EE90' } };
          statusCell.font = { color: { argb: 'FF006400' } };
          break;
        case 'INACTIVE':
          statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFA0A0' } };
          statusCell.font = { color: { argb: 'FF8B0000' } };
          break;
        case 'SUSPENDED':
          statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFF99' } };
          statusCell.font = { color: { argb: 'FFFF8C00' } };
          break;
      }
    });

    // Add summary
    const summaryRowIndex = worksheet.rowCount + 2;
    worksheet.mergeCells(`A${summaryRowIndex}:L${summaryRowIndex}`);
    const summaryCell = worksheet.getCell(`A${summaryRowIndex}`);
    const totalEarnings = data.reduce((sum, driver) => sum + driver.totalEarnings, 0);
    const totalRides = data.reduce((sum, driver) => sum + driver.totalRides, 0);
    summaryCell.value = `Total Drivers: ${data.length} | Total Rides: ${totalRides} | Total Earnings: Rs${totalEarnings.toFixed(2)}`;
    summaryCell.font = { bold: true };
    summaryCell.alignment = { horizontal: 'center' };

    // Add generated by info
    const generatedByRowIndex = worksheet.rowCount + 2;
    worksheet.mergeCells(`A${generatedByRowIndex}:L${generatedByRowIndex}`);
    const generatedByCell = worksheet.getCell(`A${generatedByRowIndex}`);
    generatedByCell.value = `Generated by: ${generatedByInfo.name} (${generatedByInfo.role}) at ${format(generatedByInfo.timestamp, 'dd/MM/yyyy HH:mm:ss')}`;
    generatedByCell.font = { size: 10, italic: true };
    generatedByCell.alignment = { horizontal: 'center' };

    // Style the worksheet
    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber > 6) { // Data rows
        row.eachCell((cell) => {
          cell.border = {
            top: { style: 'thin' },
            left: { style: 'thin' },
            bottom: { style: 'thin' },
            right: { style: 'thin' }
          };
        });
      }
    });

    return (await workbook.xlsx.writeBuffer()) as unknown as Buffer;
  }

  private async generateDriverPDFReport(data: DriverReportData[], filters: DriverReportFilters, generatedByInfo: any, companySettings: any): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 30, size: 'A4' });
      const chunks: Buffer[] = [];

      doc.on('data', chunk => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // Header
      doc.fontSize(18).font('Helvetica-Bold').text('HelloDriver', { align: 'center' });
      doc.fontSize(12).font('Helvetica').text('Driver Report', { align: 'center' });
      doc.fontSize(10).text(`Generated: ${new Date().toLocaleString()}`, { align: 'center' });
      doc.moveDown(2);

      // Table setup
      const startY = doc.y;
      const rowHeight = 20;
      const colWidths = [70, 90, 120, 80, 80, 70, 50, 50, 50, 80, 50, 60];
      const headers = ['Driver ID', 'Name', 'Email', 'Phone', 'License', 'Join Date', 'Total', 'Done', 'Cancel', 'Earnings (₹)', 'Rating', 'Status'];
      
      let currentX = 30;
      doc.fontSize(8).font('Helvetica-Bold');
      
      // Draw header row
      headers.forEach((header, i) => {
        doc.rect(currentX, startY, colWidths[i], rowHeight).stroke();
        doc.text(header, currentX + 2, startY + 5, { width: colWidths[i] - 4, align: 'center' });
        currentX += colWidths[i];
      });

      // Draw data rows
      doc.font('Helvetica').fontSize(7);
      let currentY = startY + rowHeight;
      
      data.forEach((driver) => {
        // Check if we need a new page
        if (currentY > 700) {
          doc.addPage();
          currentY = 50;
        }

        currentX = 30;
        const rowData = [
          driver.driverId.length > 10 ? driver.driverId.substring(0, 10) + '...' : driver.driverId,
          driver.driverName.length > 13 ? driver.driverName.substring(0, 13) + '...' : driver.driverName,
          driver.email.length > 18 ? driver.email.substring(0, 18) + '...' : driver.email,
          driver.phone.length > 12 ? driver.phone.substring(0, 12) + '...' : driver.phone,
          driver.licenseNumber.length > 12 ? driver.licenseNumber.substring(0, 12) + '...' : driver.licenseNumber,
          driver.joinDate,
          driver.totalRides.toString(),
          driver.completedRides.toString(),
          driver.cancelledRides.toString(),
          `Rs${driver.totalEarnings}`,
          driver.averageRating.toString(),
          driver.status
        ];

        rowData.forEach((data, i) => {
          doc.rect(currentX, currentY, colWidths[i], rowHeight).stroke();
          doc.text(String(data), currentX + 2, currentY + 5, { width: colWidths[i] - 4, align: 'left' });
          currentX += colWidths[i];
        });

        currentY += rowHeight;
      });

      // Summary
      doc.moveDown(2);
      doc.fontSize(10).font('Helvetica-Bold');
      const totalEarnings = data.reduce((sum, driver) => sum + driver.totalEarnings, 0);
      const totalRides = data.reduce((sum, driver) => sum + driver.totalRides, 0);
      doc.text(`Total Drivers: ${data.length} | Total Rides: ${totalRides} | Total Earnings: Rs${totalEarnings.toFixed(2)}`, { align: 'center' });

      // Generated by
      doc.moveDown(1);
      doc.fontSize(8).font('Helvetica-Oblique');
      doc.text(`Generated by: ${generatedByInfo.name} (${generatedByInfo.role}) at ${companySettings.reportDate}`, { align: 'center' });

      doc.end();
    });
  }

  private async generateRevenueExcelReport(data: RevenueReportData[], filters: RevenueReportFilters, generatedByInfo: any, companySettings: any): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Revenue Report');
    
    // Company header with styling
    worksheet.mergeCells('A1:G1');
    const titleCell = worksheet.getCell('A1');
    titleCell.value = companySettings.companyName;
    titleCell.font = { size: 18, bold: true, color: { argb: 'FF2E86AB' } };
    titleCell.alignment = { horizontal: 'center' };
    titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF0F8FF' } };

    worksheet.mergeCells('A2:G2');
    const addressCell = worksheet.getCell('A2');
    addressCell.value = companySettings.companyAddress;
    addressCell.font = { size: 12 };
    addressCell.alignment = { horizontal: 'center' };

    worksheet.mergeCells('A3:G3');
    const websiteCell = worksheet.getCell('A3');
    websiteCell.value = companySettings.companyWebsite;
    websiteCell.font = { size: 10, color: { argb: 'FF0066CC' } };
    websiteCell.alignment = { horizontal: 'center' };

    worksheet.mergeCells('A4:G4');
    const reportDateCell = worksheet.getCell('A4');
    reportDateCell.value = `Report Generated: ${companySettings.reportDate}`;
    reportDateCell.font = { size: 10 };
    reportDateCell.alignment = { horizontal: 'center' };

    worksheet.addRow([]);
    
    worksheet.columns = [
      { header: 'Date', key: 'date', width: 15 },
      { header: 'Total Revenue (Rs)', key: 'totalRevenue', width: 15 },
      { header: 'Ride Revenue (Rs)', key: 'rideRevenue', width: 15 },
      { header: 'Commission (Rs)', key: 'commissionRevenue', width: 15 },
      { header: 'Tax Revenue (Rs)', key: 'taxRevenue', width: 15 },
      { header: 'Total Rides', key: 'totalRides', width: 12 },
      { header: 'Avg Ride Value (Rs)', key: 'averageRideValue', width: 15 }
    ];

    // Add colored headers
    const headerRow = worksheet.addRow([
      'Date', 'Total Revenue (Rs)', 'Ride Revenue (Rs)', 'Commission (Rs)', 'Tax Revenue (Rs)', 'Total Rides', 'Avg Ride Value (Rs)'
    ]);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4472C4' } };
    headerRow.alignment = { horizontal: 'center' };

    worksheet.addRows(data);
    return (await workbook.xlsx.writeBuffer()) as unknown as Buffer;
  }

  private async generateRevenuePDFReport(data: RevenueReportData[], filters: RevenueReportFilters, generatedByInfo: any, companySettings: any): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 30, size: 'A4' });
      const chunks: Buffer[] = [];

      doc.on('data', chunk => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // Header
      doc.fontSize(18).font('Helvetica-Bold').text('HelloDriver', { align: 'center' });
      doc.fontSize(12).font('Helvetica').text('Revenue Report', { align: 'center' });
      doc.fontSize(10).text(`Generated: ${new Date().toLocaleString()}`, { align: 'center' });
      doc.fontSize(9).text(`Grouped by: ${filters.groupBy || 'day'}`, { align: 'center' });
      doc.moveDown(2);

      // Table setup
      const startY = doc.y;
      const rowHeight = 20;
      const colWidths = [100, 90, 90, 90, 90, 70, 90];
      const headers = ['Date', 'Total Revenue (Rs)', 'Ride Revenue (Rs)', 'Commission (Rs)', 'Tax Revenue (Rs)', 'Rides', 'Avg Value (Rs)'];
      
      let currentX = 30;
      doc.fontSize(8).font('Helvetica-Bold');
      
      // Draw header row
      headers.forEach((header, i) => {
        doc.rect(currentX, startY, colWidths[i], rowHeight).stroke();
        doc.text(header, currentX + 2, startY + 5, { width: colWidths[i] - 4, align: 'center' });
        currentX += colWidths[i];
      });

      // Draw data rows
      doc.font('Helvetica').fontSize(7);
      let currentY = startY + rowHeight;
      
      data.forEach((revenue) => {
        // Check if we need a new page
        if (currentY > 700) {
          doc.addPage();
          currentY = 50;
        }

        currentX = 30;
        const rowData = [
          revenue.date,
          `Rs${revenue.totalRevenue.toFixed(2)}`,
          `Rs${revenue.rideRevenue.toFixed(2)}`,
          `Rs${revenue.commissionRevenue.toFixed(2)}`,
          `Rs${revenue.taxRevenue.toFixed(2)}`,
          revenue.totalRides.toString(),
          `Rs${revenue.averageRideValue.toFixed(2)}`
        ];

        rowData.forEach((data, i) => {
          doc.rect(currentX, currentY, colWidths[i], rowHeight).stroke();
          doc.text(String(data), currentX + 2, currentY + 5, { width: colWidths[i] - 4, align: 'center' });
          currentX += colWidths[i];
        });

        currentY += rowHeight;
      });

      // Summary
      doc.moveDown(2);
      doc.fontSize(10).font('Helvetica-Bold');
      const totalRevenue = data.reduce((sum, item) => sum + item.totalRevenue, 0);
      const totalRides = data.reduce((sum, item) => sum + item.totalRides, 0);
      doc.text(`Total Revenue: Rs${totalRevenue.toFixed(2)} | Total Rides: ${totalRides}`, { align: 'center' });

      // Generated by
      doc.moveDown(1);
      doc.fontSize(8).font('Helvetica-Oblique');
      doc.text(`Generated by: ${generatedByInfo.name} (${generatedByInfo.role}) at ${companySettings.reportDate}`, { align: 'center' });

      doc.end();
    });
  }

  private async generateTaxExcelReport(data: TaxReportData[], filters: TaxReportFilters, generatedBy: string): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Tax Report');
    const companySettings = await this.getCompanySettings();
    
    // Company header with styling
    worksheet.mergeCells('A1:J1');
    const titleCell = worksheet.getCell('A1');
    titleCell.value = companySettings.companyName;
    titleCell.font = { size: 18, bold: true, color: { argb: 'FF2E86AB' } };
    titleCell.alignment = { horizontal: 'center' };
    titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF0F8FF' } };

    worksheet.mergeCells('A2:J2');
    const addressCell = worksheet.getCell('A2');
    addressCell.value = companySettings.companyAddress;
    addressCell.font = { size: 12 };
    addressCell.alignment = { horizontal: 'center' };

    worksheet.mergeCells('A3:J3');
    const websiteCell = worksheet.getCell('A3');
    websiteCell.value = companySettings.companyWebsite;
    websiteCell.font = { size: 10, color: { argb: 'FF0066CC' } };
    websiteCell.alignment = { horizontal: 'center' };

    worksheet.mergeCells('A4:J4');
    const reportDateCell = worksheet.getCell('A4');
    reportDateCell.value = `Report Generated: ${companySettings.reportDate}`;
    reportDateCell.font = { size: 10 };
    reportDateCell.alignment = { horizontal: 'center' };

    worksheet.addRow([]);
    
    worksheet.columns = [
      { header: 'Ride ID', key: 'rideId', width: 15 },
      { header: 'Driver', key: 'driverName', width: 20 },
      { header: 'User', key: 'userName', width: 20 },
      { header: 'Tax Type', key: 'taxType', width: 15 },
      { header: 'Tax Amount (Rs)', key: 'taxAmount', width: 12 },
      { header: 'Tax %', key: 'taxPercentage', width: 10 },
      { header: 'Ride Amount (Rs)', key: 'rideAmount', width: 12 },
      { header: 'Pickup', key: 'pickupLocation', width: 25 },
      { header: 'Drop', key: 'dropLocation', width: 25 },
      { header: 'Date', key: 'rideDate', width: 12 }
    ];

    // Add colored headers
    const headerRow = worksheet.addRow([
      'Ride ID', 'Driver', 'User', 'Tax Type', 'Tax Amount (Rs)', 'Tax %', 'Ride Amount (Rs)', 'Pickup', 'Drop', 'Date'
    ]);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4472C4' } };
    headerRow.alignment = { horizontal: 'center' };

    worksheet.addRows(data);
    return (await workbook.xlsx.writeBuffer()) as unknown as Buffer;
  }

  private async generateTaxPDFReport(data: TaxReportData[], filters: TaxReportFilters, generatedBy: string): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 30, size: 'A4' });
      const chunks: Buffer[] = [];

      doc.on('data', chunk => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // Header
      doc.fontSize(18).font('Helvetica-Bold').text('HelloDriver', { align: 'center' });
      doc.fontSize(12).font('Helvetica').text('Tax Report', { align: 'center' });
      doc.fontSize(10).text(`Generated: ${new Date().toLocaleString()}`, { align: 'center' });
      doc.moveDown(2);

      // Table setup
      const startY = doc.y;
      const rowHeight = 20;
      const colWidths = [80, 90, 90, 70, 60, 50, 70, 100, 100, 70];
      const headers = ['Ride ID', 'Driver', 'User', 'Tax Type', 'Tax (Rs)', 'Tax %', 'Ride (Rs)', 'Pickup', 'Drop', 'Date'];
      
      let currentX = 30;
      doc.fontSize(8).font('Helvetica-Bold');
      
      // Draw header row
      headers.forEach((header, i) => {
        doc.rect(currentX, startY, colWidths[i], rowHeight).stroke();
        doc.text(header, currentX + 2, startY + 5, { width: colWidths[i] - 4, align: 'center' });
        currentX += colWidths[i];
      });

      // Draw data rows
      doc.font('Helvetica').fontSize(7);
      let currentY = startY + rowHeight;
      
      data.forEach((tax) => {
        // Check if we need a new page
        if (currentY > 700) {
          doc.addPage();
          currentY = 50;
        }

        currentX = 30;
        const rowData = [
          tax.rideId.length > 12 ? tax.rideId.substring(0, 12) + '...' : tax.rideId,
          tax.driverName.length > 13 ? tax.driverName.substring(0, 13) + '...' : tax.driverName,
          tax.userName.length > 13 ? tax.userName.substring(0, 13) + '...' : tax.userName,
          tax.taxType.length > 10 ? tax.taxType.substring(0, 10) + '...' : tax.taxType,
          `Rs${tax.taxAmount.toFixed(2)}`,
          `${tax.taxPercentage}%`,
          `Rs${tax.rideAmount.toFixed(2)}`,
          tax.pickupLocation.length > 15 ? tax.pickupLocation.substring(0, 15) + '...' : tax.pickupLocation,
          tax.dropLocation.length > 15 ? tax.dropLocation.substring(0, 15) + '...' : tax.dropLocation,
          tax.rideDate
        ];

        rowData.forEach((data, i) => {
          doc.rect(currentX, currentY, colWidths[i], rowHeight).stroke();
          doc.text(String(data), currentX + 2, currentY + 5, { width: colWidths[i] - 4, align: 'left' });
          currentX += colWidths[i];
        });

        currentY += rowHeight;
      });

      // Summary
      doc.moveDown(2);
      doc.fontSize(10).font('Helvetica-Bold');
      const totalTax = data.reduce((sum, tax) => sum + tax.taxAmount, 0);
      const totalRideAmount = data.reduce((sum, tax) => sum + tax.rideAmount, 0);
      doc.text(`Total Tax Collected: Rs${totalTax.toFixed(2)} | Total Ride Amount: Rs${totalRideAmount.toFixed(2)}`, { align: 'center' });

      // Generated by
      doc.moveDown(1);
      doc.fontSize(8).font('Helvetica-Oblique');
      doc.text(`Generated by: ${generatedBy}`, { align: 'center' });

      doc.end();
    });
  }

  private async generateRechargeExcelReport(data: RechargeReportData[], filters: RechargeReportFilters, generatedBy: string): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Recharge Report');
    const companySettings = await this.getCompanySettings();
    
    // Company header with styling
    worksheet.mergeCells('A1:J1');
    const titleCell = worksheet.getCell('A1');
    titleCell.value = companySettings.companyName;
    titleCell.font = { size: 18, bold: true, color: { argb: 'FF2E86AB' } };
    titleCell.alignment = { horizontal: 'center' };
    titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF0F8FF' } };

    worksheet.mergeCells('A2:J2');
    const addressCell = worksheet.getCell('A2');
    addressCell.value = companySettings.companyAddress;
    addressCell.font = { size: 12 };
    addressCell.alignment = { horizontal: 'center' };

    worksheet.mergeCells('A3:J3');
    const websiteCell = worksheet.getCell('A3');
    websiteCell.value = companySettings.companyWebsite;
    websiteCell.font = { size: 10, color: { argb: 'FF0066CC' } };
    websiteCell.alignment = { horizontal: 'center' };

    worksheet.mergeCells('A4:J4');
    const reportDateCell = worksheet.getCell('A4');
    reportDateCell.value = `Report Generated: ${companySettings.reportDate}`;
    reportDateCell.font = { size: 10 };
    reportDateCell.alignment = { horizontal: 'center' };

    worksheet.addRow([]);
    
    worksheet.columns = [
      { header: 'Transaction ID', key: 'transactionId', width: 20 },
      { header: 'Account ID', key: 'accountId', width: 15 },
      { header: 'User Name', key: 'userName', width: 20 },
      { header: 'Role', key: 'userRole', width: 12 },
      { header: 'Amount (Rs)', key: 'amount', width: 12 },
      { header: 'Payment Method', key: 'paymentMethod', width: 15 },
      { header: 'Gateway', key: 'paymentGateway', width: 15 },
      { header: 'Status', key: 'status', width: 12 },
      { header: 'Date', key: 'rechargeDate', width: 15 },
      { header: 'Reference', key: 'referenceId', width: 20 }
    ];

    // Add colored headers
    const headerRow = worksheet.addRow([
      'Transaction ID', 'Account ID', 'User Name', 'Role', 'Amount (Rs)', 'Payment Method', 'Gateway', 'Status', 'Date', 'Reference'
    ]);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF4472C4' } };
    headerRow.alignment = { horizontal: 'center' };

    worksheet.addRows(data);
    return (await workbook.xlsx.writeBuffer()) as unknown as Buffer;
  }

  private async generateRechargePDFReport(data: RechargeReportData[], filters: RechargeReportFilters, generatedBy: string): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 30, size: 'A4' });
      const chunks: Buffer[] = [];

      doc.on('data', chunk => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // Header
      doc.fontSize(18).font('Helvetica-Bold').text('HelloDriver', { align: 'center' });
      doc.fontSize(12).font('Helvetica').text('Recharge Report', { align: 'center' });
      doc.fontSize(10).text(`Generated: ${new Date().toLocaleString()}`, { align: 'center' });
      doc.moveDown(2);

      // Table setup
      const startY = doc.y;
      const rowHeight = 20;
      const colWidths = [100, 80, 100, 60, 70, 80, 80, 60, 80, 100];
      const headers = ['Transaction ID', 'Account ID', 'User Name', 'Role', 'Amount (Rs)', 'Method', 'Gateway', 'Status', 'Date', 'Reference'];
      
      let currentX = 30;
      doc.fontSize(8).font('Helvetica-Bold');
      
      // Draw header row
      headers.forEach((header, i) => {
        doc.rect(currentX, startY, colWidths[i], rowHeight).stroke();
        doc.text(header, currentX + 2, startY + 5, { width: colWidths[i] - 4, align: 'center' });
        currentX += colWidths[i];
      });

      // Draw data rows
      doc.font('Helvetica').fontSize(7);
      let currentY = startY + rowHeight;
      
      data.forEach((recharge) => {
        // Check if we need a new page
        if (currentY > 700) {
          doc.addPage();
          currentY = 50;
        }

        currentX = 30;
        const rowData = [
          recharge.transactionId.length > 15 ? recharge.transactionId.substring(0, 15) + '...' : recharge.transactionId,
          recharge.accountId.length > 12 ? recharge.accountId.substring(0, 12) + '...' : recharge.accountId,
          recharge.userName.length > 15 ? recharge.userName.substring(0, 15) + '...' : recharge.userName,
          recharge.userRole,
          `Rs${recharge.amount.toFixed(2)}`,
          recharge.paymentMethod.length > 12 ? recharge.paymentMethod.substring(0, 12) + '...' : recharge.paymentMethod,
          recharge.paymentGateway.length > 12 ? recharge.paymentGateway.substring(0, 12) + '...' : recharge.paymentGateway,
          recharge.status,
          recharge.rechargeDate,
          recharge.referenceId.length > 15 ? recharge.referenceId.substring(0, 15) + '...' : recharge.referenceId
        ];

        rowData.forEach((data, i) => {
          doc.rect(currentX, currentY, colWidths[i], rowHeight).stroke();
          doc.text(String(data), currentX + 2, currentY + 5, { width: colWidths[i] - 4, align: 'left' });
          currentX += colWidths[i];
        });

        currentY += rowHeight;
      });

      // Summary
      doc.moveDown(2);
      doc.fontSize(10).font('Helvetica-Bold');
      const totalAmount = data.reduce((sum, recharge) => sum + recharge.amount, 0);
      doc.text(`Total Recharges: ${data.length} | Total Amount: Rs${totalAmount.toFixed(2)}`, { align: 'center' });

      // Generated by
      doc.moveDown(1);
      doc.fontSize(8).font('Helvetica-Oblique');
      doc.text(`Generated by: ${generatedBy}`, { align: 'center' });

      doc.end();
    });
  }

  private getUserName(user: any): string {
    if (!user) return 'System Admin';
    
    // Check staff detail first (for admin/staff users)
    if (user.staffDetail?.firstName && user.staffDetail?.lastName) {
      return `${user.staffDetail.firstName} ${user.staffDetail.lastName}`;
    }
    
    // Check user detail (for regular users)
    if (user.userDetail?.firstName && user.userDetail?.lastName) {
      return `${user.userDetail.firstName} ${user.userDetail.lastName}`;
    }
    
    // Fallback to userId or email
    return user.userId || user.email || 'System Admin';
  }

  private async getCompanySettings(): Promise<any> {
    const globalParams = await this.globalParametersService.getGlobalParameters();
    const currentTime = new Date();
    
    const settings = await this.settingRepository.findOne({ where: {} });
    
    return {
      companyName: settings?.companyName || 'HelloDriver',
      companyAddress: settings?.companyAddress || '123 Business Street, City, State, Country',
      companyWebsite: settings?.companyWebsite || 'https://hellodriver.com',
      logoLight: settings?.logoLight || '',
      reportDate: format(currentTime, 'dd/MM/yyyy HH:mm:ss', { timeZone: globalParams.defaultTimezone })
    };
  }

  // Visual Data Methods
  async getRideChartData(startDate?: string, endDate?: string) {
    return await this.visualDataService.getRideChartData(startDate, endDate);
  }

  async getWalletChartData(startDate?: string, endDate?: string) {
    return await this.visualDataService.getWalletChartData(startDate, endDate);
  }

  async getRevenueChartData(startDate?: string, endDate?: string) {
    return await this.visualDataService.getRevenueChartData(startDate, endDate);
  }

  async getDashboardStats(startDate?: string, endDate?: string) {
    return await this.visualDataService.getDashboardStats(startDate, endDate);
  }

  async getMonthlyTrends(year: number) {
    return await this.visualDataService.getMonthlyTrends(year);
  }
}