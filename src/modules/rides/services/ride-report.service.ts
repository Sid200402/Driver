/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable, HttpStatus } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between, In } from 'typeorm';
import { toZonedTime, format } from 'date-fns-tz';
import * as ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import { Ride } from '../entities/ride.entity';
import { Account } from '../../account/entities/account.entity';
import { Setting } from '../../settings/entities/setting.entity';
import { GlobalParametersService } from '../../global-parameters/global-parameters.service';
import { CustomException } from '../../../shared/exceptions/custom.exception';
import { MESSAGE_CODES } from '../../../shared/constants/message-codes';
import { MessageType } from '../../../shared/enums/message-type.enum';
import { RideStatus } from '../../../shared/enums/ride-status.enum';
import { UserRoles } from '../../../shared/enums/accouts.enum';

export interface RideReportFilters {
  dateFilter: 'today' | 'date' | 'dateRange';
  startDate?: string;
  endDate?: string;
  status?: RideStatus[];
  exportFormat: 'excel' | 'pdf';
  paymentMethod?: string; // Optional payment method filter
}

export interface RideReportData {
  rideId: string;
  userName: string;
  userId: string;
  driverName: string;
  driverId: string;
  pickup: string;
  drop: string;
  fare: number;
  status: string;
  dateTime: string;
}

export interface CompanySettings {
  companyName: string;
  companyAddress: string;
  companyWebsite: string;
  logoLight: string;
  reportDate: string;
}

@Injectable()
export class RideReportService {
  constructor(
    @InjectRepository(Ride)
    private readonly rideRepository: Repository<Ride>,
    @InjectRepository(Account)
    private readonly accountRepository: Repository<Account>,
    @InjectRepository(Setting)
    private readonly settingRepository: Repository<Setting>,
    private readonly globalParametersService: GlobalParametersService,
  ) {}

  async generateRideReport(
    filters: RideReportFilters,
    generatedBy: string,
    userRole: UserRoles
  ): Promise<Buffer> {
    const companySettings = await this.getCompanySettings();

    const rideData = await this.getFilteredRides(filters);

    const generatedByUser = await this.accountRepository.findOne({
      where: { id: generatedBy },
      relations: ['userDetail', 'staffDetail']
    });

    const generatedByInfo = {
      name: this.getUserName(generatedByUser),
      role: userRole || 'ADMIN',
      timestamp: await this.getCurrentTime()
    };

    if (filters.exportFormat === 'excel') {
      return await this.generateExcelReport(rideData, companySettings, generatedByInfo, filters);
    } else {
      return await this.generatePDFReport(rideData, companySettings, generatedByInfo, filters);
    }
  }

  private async getCompanySettings(): Promise<CompanySettings> {
    const globalParams = await this.globalParametersService.getGlobalParameters();
    const currentTime = await this.getCurrentTime();
    
    const settings = await this.settingRepository.findOne({ where: {} });
    
    return {
      companyName: settings?.companyName || 'HelloDriver',
      companyAddress: settings?.companyAddress || '123 Business Street, City, State, Country',
      companyWebsite: settings?.companyWebsite || 'https://hellodriver.com',
      logoLight: settings?.logoLight || '',
      reportDate: format(currentTime, 'dd/MM/yyyy HH:mm:ss', { timeZone: globalParams.defaultTimezone })
    };
  }

  private async getFilteredRides(filters: RideReportFilters): Promise<RideReportData[]> {
    const currentTime = await this.getCurrentTime();
    let startDate: Date;
    let endDate: Date;

    // Handle date filters
    switch (filters.dateFilter) {
      case 'today':
        startDate = new Date(currentTime);
        startDate.setHours(0, 0, 0, 0);
        endDate = new Date(currentTime);
        endDate.setHours(23, 59, 59, 999);
        break;
      
      case 'date':
        if (!filters.startDate) {
          throw new CustomException(
            { code: 'INVALID_DATE_FILTER', message: 'Start date is required for date filter' },
            MessageType.ERROR,
            HttpStatus.BAD_REQUEST
          );
        }
        startDate = new Date(filters.startDate);
        startDate.setHours(0, 0, 0, 0);
        endDate = new Date(filters.startDate);
        endDate.setHours(23, 59, 59, 999);
        break;
      
      case 'dateRange':
        if (!filters.startDate || !filters.endDate) {
          throw new CustomException(
            { code: 'INVALID_DATE_RANGE', message: 'Both start date and end date are required for date range filter' },
            MessageType.ERROR,
            HttpStatus.BAD_REQUEST
          );
        }
        startDate = new Date(filters.startDate);
        startDate.setHours(0, 0, 0, 0);
        endDate = new Date(filters.endDate);
        endDate.setHours(23, 59, 59, 999);
        break;
      
      default:
        throw new CustomException(
          { code: 'INVALID_DATE_FILTER', message: 'Invalid date filter type' },
          MessageType.ERROR,
          HttpStatus.BAD_REQUEST
        );
    }

    // Build query
    const queryBuilder = this.rideRepository
      .createQueryBuilder('ride')
      .leftJoinAndSelect('ride.userAccount', 'userAccount')
      .leftJoinAndSelect('userAccount.userDetail', 'userDetail')
      .leftJoinAndSelect('ride.driverAccount', 'driverAccount')
      .leftJoinAndSelect('driverAccount.driver', 'driver')
      .where('ride.createdAt BETWEEN :startDate AND :endDate', { startDate, endDate });

    // Add status filter if provided
    if (filters.status && filters.status.length > 0) {
      queryBuilder.andWhere('ride.status IN (:...statuses)', { statuses: filters.status });
    }

    // Add payment method filter if provided (optional)
    if (filters.paymentMethod) {
      queryBuilder.andWhere('ride.paymentMethod = :paymentMethod', { paymentMethod: filters.paymentMethod });
    }

    const rides = await queryBuilder
      .orderBy('ride.createdAt', 'DESC')
      .getMany();

    // Transform data
    return rides.map(ride => ({
      rideId: ride.rideId,
      userName: ride.userAccount?.userDetail?.firstName && ride.userAccount?.userDetail?.lastName
        ? `${ride.userAccount.userDetail.firstName} ${ride.userAccount.userDetail.lastName}`
        : ride.userAccount?.userId || 'N/A',
      userId: ride.userAccount?.userId || 'N/A',
      driverName: ride.driverAccount?.driver?.name || 'N/A',
      driverId: ride.driverAccount?.userId || ride.driverAccount?.id || 'N/A',
      pickup: ride.pickupLocation || 'N/A',
      drop: ride.dropoffLocation || 'N/A',
      fare: ride.actualFare || ride.estimatedFare || 0,
      status: ride.status,
      dateTime: format(ride.createdAt, 'dd/MM/yyyy HH:mm:ss')
    }));
  }

  private async generateExcelReport(
    rideData: RideReportData[],
    companySettings: CompanySettings,
    generatedByInfo: any,
    filters: RideReportFilters
  ): Promise<Buffer> {
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Rides Report');

    // Set column widths
    worksheet.columns = [
      { header: 'Ride ID', key: 'rideId', width: 20 },
      { header: 'User Name', key: 'userName', width: 20 },
      { header: 'User ID', key: 'userId', width: 15 },
      { header: 'Driver Name', key: 'driverName', width: 20 },
      { header: 'Driver ID', key: 'driverId', width: 15 },
      { header: 'Pickup Location', key: 'pickup', width: 30 },
      { header: 'Drop Location', key: 'drop', width: 30 },
      { header: 'Fare (Rs)', key: 'fare', width: 12 },
      { header: 'Status', key: 'status', width: 15 },
      { header: 'Date & Time', key: 'dateTime', width: 20 }
    ];

    // Add company header with logo
    worksheet.mergeCells('A1:J1');
    const titleCell = worksheet.getCell('A1');
    titleCell.value = companySettings.companyName;
    titleCell.font = { size: 18, bold: true, color: { argb: 'FF2E86AB' } };
    titleCell.alignment = { horizontal: 'center' };
    titleCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFF0F8FF' }
    };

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
    let filterText = `Filter: ${filters.dateFilter}`;
    if (filters.startDate) filterText += ` (${filters.startDate}`;
    if (filters.endDate) filterText += ` to ${filters.endDate}`;
    if (filters.startDate) filterText += ')';
    if (filters.status && filters.status.length > 0) {
      filterText += ` | Status: ${filters.status.join(', ')}`;
    }
    filterCell.value = filterText;
    filterCell.font = { size: 10, italic: true };
    filterCell.alignment = { horizontal: 'center' };

    // Add empty row
    worksheet.addRow([]);

    // Add headers (row 7)
    const headerRow = worksheet.addRow([
      'Ride ID', 'User Name', 'User ID', 'Driver Name', 'Driver ID',
      'Pickup Location', 'Drop Location', 'Fare (Rs)', 'Status', 'Date & Time'
    ]);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4472C4' }
    };
    headerRow.alignment = { horizontal: 'center' };

    // Add data with status color coding
    rideData.forEach(ride => {
      const row = worksheet.addRow([
        ride.rideId,
        ride.userName,
        ride.userId,
        ride.driverName,
        ride.driverId,
        ride.pickup,
        ride.drop,
        ride.fare,
        ride.status,
        ride.dateTime
      ]);
      
      // Color code status cell
      const statusCell = row.getCell(9);
      switch (ride.status) {
        case 'COMPLETED':
          statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF90EE90' } };
          statusCell.font = { color: { argb: 'FF006400' } };
          break;
        case 'CANCELLED':
          statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFA0A0' } };
          statusCell.font = { color: { argb: 'FF8B0000' } };
          break;
        case 'ONGOING':
          statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFF99' } };
          statusCell.font = { color: { argb: 'FFFF8C00' } };
          break;
        case 'PENDING':
          statusCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFADD8E6' } };
          statusCell.font = { color: { argb: 'FF000080' } };
          break;
      }
    });

    // Add summary
    const summaryRowIndex = worksheet.rowCount + 2;
    worksheet.mergeCells(`A${summaryRowIndex}:J${summaryRowIndex}`);
    const summaryCell = worksheet.getCell(`A${summaryRowIndex}`);
    const totalRevenue = rideData.reduce((sum, ride) => sum + (Number(ride.fare) || 0), 0);
    summaryCell.value = `Total Rides: ${rideData.length} | Total Revenue: Rs${totalRevenue.toFixed(2)}`;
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

    return await workbook.xlsx.writeBuffer() as unknown as Buffer;
  }

  private async generatePDFReport(
    rideData: RideReportData[],
    companySettings: CompanySettings,
    generatedByInfo: any,
    filters: RideReportFilters
  ): Promise<Buffer> {
    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 30, size: [842, 1191] }); // A3 landscape for better table fit
      const chunks: Buffer[] = [];

      doc.on('data', chunk => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));
      doc.on('error', reject);

      // Header with company info
      doc.fontSize(20).font('Helvetica-Bold').text(companySettings.companyName, { align: 'center' });
      doc.fontSize(12).font('Helvetica').text(companySettings.companyAddress, { align: 'center' });
      doc.fontSize(10).text(companySettings.companyWebsite, { align: 'center' });
      doc.fontSize(10).text(`Report Generated: ${companySettings.reportDate}`, { align: 'center' });
      
      // Filter info
      let filterText = `Filter: ${filters.dateFilter}`;
      if (filters.startDate) filterText += ` (${filters.startDate}`;
      if (filters.endDate) filterText += ` to ${filters.endDate}`;
      if (filters.startDate) filterText += ')';
      if (filters.status && filters.status.length > 0) {
        filterText += ` | Status: ${filters.status.join(', ')}`;
      }
      doc.fontSize(9).font('Helvetica-Oblique').text(filterText, { align: 'center' });
      
      doc.moveDown(2);

      // Table headers - flexible width based on content
      const startY = doc.y;
      const rowHeight = 25;
      const pageWidth = doc.page.width - 60; // Account for margins
      const colCount = 10;
      const colWidth = pageWidth / colCount;
      const headers = ['Ride ID', 'User Name', 'User ID', 'Driver Name', 'Driver ID', 'Pickup', 'Drop', 'Fare', 'Status', 'Date/Time'];
      
      let currentX = 30;
      doc.fontSize(8).font('Helvetica-Bold');
      
      // Draw header row
      headers.forEach((header, i) => {
        doc.rect(currentX, startY, colWidth, rowHeight).stroke();
        doc.text(header, currentX + 2, startY + 5, { width: colWidth - 4, align: 'center' });
        currentX += colWidth;
      });

      // Draw data rows
      doc.font('Helvetica').fontSize(7);
      let currentY = startY + rowHeight;
      
      rideData.forEach((ride, index) => {
        // Check if we need a new page - flexible height
        if (currentY > doc.page.height - 100) {
          doc.addPage();
          currentY = 50;
        }

        currentX = 30;
        const rowData = [
          ride.rideId,
          ride.userName.length > 12 ? ride.userName.substring(0, 12) + '...' : ride.userName,
          ride.userId,
          ride.driverName.length > 12 ? ride.driverName.substring(0, 12) + '...' : ride.driverName,
          ride.driverId,
          ride.pickup.length > 15 ? ride.pickup.substring(0, 15) + '...' : ride.pickup,
          ride.drop.length > 15 ? ride.drop.substring(0, 15) + '...' : ride.drop,
          `Rs${Number(ride.fare) || 0}`,
          ride.status,
          ride.dateTime
        ];

        rowData.forEach((data, i) => {
          doc.rect(currentX, currentY, colWidth, rowHeight).stroke();
          doc.text(String(data), currentX + 2, currentY + 5, { width: colWidth - 4, align: 'left' });
          currentX += colWidth;
        });

        currentY += rowHeight;
      });

      // Summary
      doc.moveDown(2);
      doc.fontSize(10).font('Helvetica-Bold');
      const totalRevenue = rideData.reduce((sum, ride) => sum + (Number(ride.fare) || 0), 0);
      doc.text(`Total Rides: ${rideData.length} | Total Revenue: Rs${totalRevenue.toFixed(2)}`, { align: 'center' });

      // Generated by
      doc.moveDown(1);
      doc.fontSize(8).font('Helvetica-Oblique');
      doc.text(`Generated by: ${generatedByInfo.name} (${generatedByInfo.role}) at ${format(generatedByInfo.timestamp, 'dd/MM/yyyy HH:mm:ss')}`, { align: 'center' });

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

  private async getCurrentTime(): Promise<Date> {
    const globalParams = await this.globalParametersService.getGlobalParameters();
    const timezone = globalParams.defaultTimezone;
    return toZonedTime(new Date(), timezone);
  }
}