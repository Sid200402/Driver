/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { HttpStatus, Injectable, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThanOrEqual, Not } from 'typeorm';
import type { PaginatedResult } from '../../core/interfaces/paginated-result.interface';
import { CacheService } from '../../core/services/cache.service';
import { QueryBuilderService, QueryConfig } from '../../core/services/query-builder.service';
import { MESSAGE_CODES } from '../../shared/constants/message-codes';
import { CommissionType } from '../../shared/enums/commission.enum';
import { MessageType } from '../../shared/enums/message-type.enum';
import { DefaultStatus } from '../../shared/enums/status.enum';
import { TripType } from '../../shared/enums/trip-type.enum';
import { CustomException } from '../../shared/exceptions/custom.exception';
import { ServiceTypesService } from '../service-types/service-types.service';
import { VehicleTypesService } from '../vehicle-types/vehicle-types.service';
import { TransmissionTypeService } from '../transmission-type/transmission-type.service';
import { Ride } from '../rides/entities/ride.entity';
import { RideStatus } from '../../shared/enums/ride-status.enum';
import { TaxMaster } from '../tax-master/entities/tax-master.entity';
import type { CreateCommissionRuleDto } from './dto/create-commission-rule.dto';
import type { QueryCommissionRuleDto } from './dto/query-commission-rule.dto';
import type { QueryDriverCommissionDto } from './dto/query-driver-commission.dto';
import type { QueryDriverCommissionListDto } from './dto/query-driver-commission-list.dto';
import type { UpdateCommissionRuleDto } from './dto/update-commission-rule.dto';
import type { CalculateCommissionDto } from './dto/calculate-commission.dto';
import { CommissionRule } from './entities/commission-rule.entity';
import type { ICommissionMasterService } from './interfaces/commission-master-service.interface';

@Injectable()
export class CommissionMasterService implements ICommissionMasterService {
  private readonly queryConfig: QueryConfig<CommissionRule> = {
    alias: 'commission',
    searchFields: ['commissionId'],
    sortableFields: ['commissionId', 'type', 'value', 'createdAt'],
    defaultSortField: 'createdAt',
    customFilters: (qb, query: QueryCommissionRuleDto) => {
      if (query.type?.length) {
        qb.andWhere('commission.type IN (:...type)', { type: query.type });
      }
      if (query.status?.length) {
        qb.andWhere('commission.status IN (:...status)', { status: query.status });
      }
    },
  };

  constructor(
    @InjectRepository(CommissionRule)
    private readonly commissionRuleRepository: Repository<CommissionRule>,
    @InjectRepository(Ride)
    private readonly rideRepository: Repository<Ride>,
    @InjectRepository(TaxMaster)
    private readonly taxMasterRepository: Repository<TaxMaster>,
    private readonly serviceTypesService: ServiceTypesService,
    @Inject('IVehicleTypesService')
    private readonly vehicleTypesService: VehicleTypesService,
    private readonly transmissionTypeService: TransmissionTypeService,
    private readonly cacheService: CacheService,
    private readonly queryBuilderService: QueryBuilderService,
  ) {}

  async findAll(query: QueryCommissionRuleDto): Promise<PaginatedResult<CommissionRule>> {
    const cacheKey = `commission_rules:${JSON.stringify(query)}`;
    const cached = await this.cacheService.get<PaginatedResult<CommissionRule>>(cacheKey);

    if (cached) {
      return cached;
    }

    const { limit = 10, offset = 0 } = query;
    
    // If no status provided, exclude deleted records by default
    if (!query.status || query.status.length === 0) {
      query.status = [DefaultStatus.ACTIVE, DefaultStatus.DEACTIVE, DefaultStatus.PENDING];
    }
    
    const queryBuilder = this.queryBuilderService.buildQuery(
      this.commissionRuleRepository,
      query,
      this.queryConfig,
    );

    const result = await this.queryBuilderService.paginate(queryBuilder, offset, limit);
    await this.cacheService.set(cacheKey, result, 300);
    return result;
  }

  async findOne(id: string): Promise<CommissionRule> {
    const cacheKey = `commission_rule:${id}`;
    const cached = await this.cacheService.get<CommissionRule>(cacheKey);
    if (cached) return cached;

    const rule = await this.commissionRuleRepository.findOne({
      where: { id, status: DefaultStatus.ACTIVE },
    });

    if (!rule) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    await this.cacheService.set(cacheKey, rule, 300);
    return rule;
  }

  async create(createDto: CreateCommissionRuleDto): Promise<CommissionRule> {
    const serviceType = await this.serviceTypesService.findOne(createDto.serviceTypeId);
    if (!serviceType) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    const commissionId = await this.generateCommissionId();
    const commissionRule = this.commissionRuleRepository.create({
      ...createDto,
      commissionId,
    });

    const savedRule = await this.commissionRuleRepository.save(commissionRule);
    await this.clearCommissionCache();
    return savedRule;
  }

  async update(id: string, updateDto: UpdateCommissionRuleDto): Promise<CommissionRule> {
    const commissionRule = await this.commissionRuleRepository.findOne({ where: { id } });
    if (!commissionRule) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    if (updateDto.serviceTypeId) {
      const serviceType = await this.serviceTypesService.findOne(updateDto.serviceTypeId);
      if (!serviceType) {
        throw new CustomException(
          MESSAGE_CODES.NOT_FOUND,
          MessageType.ERROR,
          HttpStatus.NOT_FOUND,
        );
      }
    }

    Object.assign(commissionRule, updateDto);
    const updatedRule = await this.commissionRuleRepository.save(commissionRule);
    await this.clearCommissionCache(id);
    return updatedRule;
  }

  async status(id: string, status: DefaultStatus, updatedBy: string): Promise<CommissionRule> {
    const rule = await this.commissionRuleRepository.findOne({ where: { id } });
    if (!rule) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    rule.status = status;
    rule.updatedBy = updatedBy;
    const updatedRule = await this.commissionRuleRepository.save(rule);
    await this.clearCommissionCache(id);
    return updatedRule;
  }

  async getStats(): Promise<{
    totalRules: number;
    activeRules: number;
    totalCommissionMTD: number;
    avgCommissionRate: number;
    statusCounts: {
      all: number;
      active: number;
      deactive: number;
      pending: number;
      deleted: number;
    };
  }> {
    const totalRules = await this.commissionRuleRepository.count({
      where: { status: Not(DefaultStatus.DELETED) },
    });
    const activeRules = await this.commissionRuleRepository.count({
      where: { status: DefaultStatus.ACTIVE },
    });
    const deactiveRules = await this.commissionRuleRepository.count({
      where: { status: DefaultStatus.DEACTIVE },
    });
    const pendingRules = await this.commissionRuleRepository.count({
      where: { status: DefaultStatus.PENDING },
    });
    const deletedRules = await this.commissionRuleRepository.count({
      where: { status: DefaultStatus.DELETED },
    });
    const allRules = totalRules; // All except deleted

    // Calculate MTD (Month-To-Date) commission
    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const mtdResult = await this.rideRepository
      .createQueryBuilder('ride')
      .select('SUM(ride.commissionAmount)', 'total')
      .where('ride.status = :status', { status: RideStatus.COMPLETED })
      .andWhere('ride.completedAt >= :startDate', { startDate: startOfMonth })
      .getRawOne();

    const totalCommissionMTD = Number(mtdResult?.total || 0);

    // Calculate average commission rate
    const avgResult = await this.commissionRuleRepository
      .createQueryBuilder('rule')
      .select('AVG(rule.value)', 'avg')
      .where('rule.status = :status', { status: DefaultStatus.ACTIVE })
      .andWhere('rule.type = :type', { type: CommissionType.PERCENTAGE })
      .getRawOne();

    const avgCommissionRate = Number(avgResult?.avg || 0);

    return {
      totalRules,
      activeRules,
      totalCommissionMTD,
      avgCommissionRate,
      statusCounts: {
        all: allRules,
        active: activeRules,
        deactive: deactiveRules,
        pending: pendingRules,
        deleted: deletedRules,
      },
    };
  }

  async getDriverEarnings(driverAccountId: string, query: QueryDriverCommissionDto) {
    const qb = this.rideRepository
      .createQueryBuilder('ride')
      .leftJoinAndSelect('ride.serviceType', 'serviceType')
      .where('ride.driverAccountId = :driverAccountId', { driverAccountId })
      .andWhere('ride.status = :status', { status: RideStatus.COMPLETED });

    if (query.serviceTypeId) {
      qb.andWhere('ride.serviceId = :serviceId', { serviceId: query.serviceTypeId });
    }

    const rides = await qb.getMany();

    const groupedByService = rides.reduce((acc, ride) => {
      const serviceId = ride.serviceId;
      const serviceName = ride.serviceType?.name || 'Unknown';

      if (!acc[serviceId]) {
        acc[serviceId] = {
          serviceId,
          serviceName,
          totalCommission: 0,
          totalEarnings: 0,
          rideCount: 0,
        };
      }

      acc[serviceId].totalCommission += Number(ride.commissionAmount || 0);
      acc[serviceId].totalEarnings += Number(ride.driverEarnings || 0);
      acc[serviceId].rideCount += 1;

      return acc;
    }, {});

    const summary = Object.values(groupedByService);
    const totalCommission = summary.reduce((sum, item: any) => sum + item.totalCommission, 0);
    const totalEarnings = summary.reduce((sum, item: any) => sum + item.totalEarnings, 0);
    const totalRides = summary.reduce((sum, item: any) => sum + item.rideCount, 0);

    return {
      summary,
      totals: {
        totalCommission,
        totalEarnings,
        totalRides,
      },
    };
  }

  async calculateCommission(dto: CalculateCommissionDto): Promise<{
    fareBreakdown: {
      baseFare: number;
      vehicleFare: number;
      transmissionFare: number;
      nightCharges: number;
      tripMultiplier: number;
      totalFare: number;
    };
    commissionBreakdown: {
      commissionRule: {
        type: string;
        value: number;
        description: string;
      } | null;
      commissionAmount: number;
      taxBreakdown: Array<{
        name: string;
        percentage: number;
        amount: number;
      }>;
      totalTaxAmount: number;
      totalDeduction: number;
    };
    driverEarnings: number;
    timeBreakdown?: {
      totalHours: number;
      dayHours: number;
      nightHours: number;
      totalDays: number;
    };
  }> {
    // Validate service type
    const serviceType = await this.serviceTypesService.findOne(dto.serviceTypeId);
    if (!serviceType) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    // Validate vehicle type
    const vehicleType = await this.vehicleTypesService.findOne(dto.vehicleTypeId);
    if (!vehicleType) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    // Validate transmission type
    const transmissionType = await this.transmissionTypeService.findOne(dto.transmissionTypeId);
    if (!transmissionType) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    // Validate hours/days requirements
    if (!dto.hours && !dto.days) {
      throw new CustomException(
        { code: 'VALIDATION_ERROR', message: 'Either hours or days must be specified' },
        MessageType.ERROR,
        HttpStatus.BAD_REQUEST,
      );
    }

    if (dto.hours && !serviceType.isHour) {
      throw new CustomException(
        { code: 'VALIDATION_ERROR', message: 'Hourly booking not allowed for this service type' },
        MessageType.ERROR,
        HttpStatus.BAD_REQUEST,
      );
    }

    if (dto.days && !serviceType.isDay) {
      throw new CustomException(
        { code: 'VALIDATION_ERROR', message: 'Daily booking not allowed for this service type' },
        MessageType.ERROR,
        HttpStatus.BAD_REQUEST,
      );
    }

    if (serviceType.isRideType && !dto.tripType) {
      throw new CustomException(
        { code: 'VALIDATION_ERROR', message: 'Trip type is required for ride services' },
        MessageType.ERROR,
        HttpStatus.BAD_REQUEST,
      );
    }

    // Calculate fare breakdown
    const fareCalculation = await this.calculateFareBreakdown(dto, serviceType, vehicleType, transmissionType);
    
    // Get commission rule
    const commissionRule = await this.commissionRuleRepository.findOne({
      where: { serviceTypeId: dto.serviceTypeId, status: DefaultStatus.ACTIVE },
    });

    // Calculate commission
    let commissionAmount = 0;
    let commissionRuleInfo: {
      type: string;
      value: number;
      description: string;
    } | null = null;
    
    if (commissionRule) {
      const value = Number(commissionRule.value) || 0;
      commissionAmount = commissionRule.type === CommissionType.PERCENTAGE
        ? (fareCalculation.totalFare * value) / 100
        : value;
      
      commissionRuleInfo = {
        type: commissionRule.type,
        value: commissionRule.value,
        description: commissionRule.type === CommissionType.PERCENTAGE 
          ? `${commissionRule.value}% of fare`
          : `₹${commissionRule.value} fixed commission`
      };
    }

    // Get active taxes
    const activeTaxes = await this.taxMasterRepository.find({
      where: { status: DefaultStatus.ACTIVE },
    });

    // Calculate tax breakdown (tax is calculated on commission amount)
    const taxBreakdown = activeTaxes.map(tax => {
      const percentage = Number(tax.percentage) || 0;
      const amount = (commissionAmount * percentage) / 100;
      return {
        name: tax.name,
        percentage,
        amount: Math.round(amount * 100) / 100
      };
    });

    const totalTaxAmount = taxBreakdown.reduce((sum, tax) => sum + tax.amount, 0);
    const totalDeduction = commissionAmount + totalTaxAmount;
    const driverEarnings = fareCalculation.totalFare - totalDeduction;

    return {
      fareBreakdown: fareCalculation,
      commissionBreakdown: {
        commissionRule: commissionRuleInfo,
        commissionAmount: Math.round(commissionAmount * 100) / 100,
        taxBreakdown,
        totalTaxAmount: Math.round(totalTaxAmount * 100) / 100,
        totalDeduction: Math.round(totalDeduction * 100) / 100
      },
      driverEarnings: Math.round(driverEarnings * 100) / 100,
      timeBreakdown: fareCalculation.timeBreakdown
    };
  }

  private async calculateFareBreakdown(
    dto: CalculateCommissionDto,
    serviceType: any,
    vehicleType: any,
    transmissionType: any
  ): Promise<{
    baseFare: number;
    vehicleFare: number;
    transmissionFare: number;
    nightCharges: number;
    tripMultiplier: number;
    totalFare: number;
    timeBreakdown?: {
      totalHours: number;
      dayHours: number;
      nightHours: number;
      totalDays: number;
    };
  }> {
    let totalHours = 0;
    let totalDays = 0;
    let dayHours = 0;
    let nightHours = 0;
    let bookingType: 'HOURLY' | 'DAILY' = 'HOURLY';

    // Rule: If hours > 12, convert to days
    if (dto.hours && dto.hours > 12) {
      totalDays = Math.ceil(dto.hours / 12);
      bookingType = 'DAILY';
    } else if (dto.hours) {
      totalHours = dto.hours;
      bookingType = 'HOURLY';
      const startTime = dto.scheduledAt ? new Date(dto.scheduledAt) : new Date();
      const split = this.calculateDayNightHours(totalHours, startTime, serviceType);
      dayHours = split.dayHours;
      nightHours = split.nightHours;
    } else if (dto.days) {
      totalDays = dto.days;
      bookingType = 'DAILY';
    }

    // Calculate base fare
    let baseFare = 0;
    let nightCharges = 0;
    let tripMultiplier = 1;
    const vehicleFare = Number(vehicleType.fare || 0);
    const transmissionFare = Number(transmissionType.fare || 0);

    if (bookingType === 'DAILY') {
      // Daily booking: Flat rate per day (no night charges)
      baseFare = Number(serviceType.baseFare || 0) * totalDays;
      
      // Apply trip type multiplier for outstation
      if (dto.tripType === TripType.TWO_WAY) {
        tripMultiplier = Number(serviceType.twoWayMultiplier || 1);
      } else if (dto.tripType === TripType.ONE_WAY) {
        tripMultiplier = Number(serviceType.oneWayMultiplier || 1);
      }
      baseFare *= tripMultiplier;
    } else {
      // Hourly booking: Base fare always applies + night charges if applicable
      const dayRate = Number(serviceType.baseFare || 0);
      const nightRate = Number(serviceType.perHourNightPrice || 0);
      
      // Base fare is always charged (minimum 1 hour)
      baseFare = dayRate * Math.max(1, dayHours);
      
      // Add night charges if there are night hours
      nightCharges = nightRate * nightHours;
    }

    const totalFare = Math.round((baseFare + nightCharges + vehicleFare + transmissionFare) * 100) / 100;

    return {
      baseFare: Math.round(baseFare * 100) / 100,
      vehicleFare: Math.round(vehicleFare * 100) / 100,
      transmissionFare: Math.round(transmissionFare * 100) / 100,
      nightCharges: Math.round(nightCharges * 100) / 100,
      tripMultiplier,
      totalFare,
      timeBreakdown: {
        totalHours,
        dayHours,
        nightHours,
        totalDays
      }
    };
  }

  private calculateDayNightHours(
    totalHours: number,
    startTime: Date,
    serviceType: any,
  ): { dayHours: number; nightHours: number } {
    const dayStart = serviceType.dayStartTime || '06:00:00';
    const nightStart = serviceType.nightStartTime || '22:00:00';

    const dayStartHour = parseInt(dayStart.split(':')[0]);
    const nightStartHour = parseInt(nightStart.split(':')[0]);

    let dayHours = 0;
    let nightHours = 0;
    let currentTime = new Date(startTime);

    for (let i = 0; i < totalHours; i++) {
      const currentHour = currentTime.getHours();
      const isNight = currentHour >= nightStartHour || currentHour < dayStartHour;

      if (isNight) {
        nightHours++;
      } else {
        dayHours++;
      }

      currentTime.setHours(currentTime.getHours() + 1);
    }

    return { dayHours, nightHours };
  }

  async getDriverCommissionList(query: QueryDriverCommissionListDto): Promise<{
    data: Array<{
      commissionId: string;
      serviceType: {
        id: string;
        name: string;
        description: string;
        icon: string;
        baseFare: number;
        isHour: boolean;
        isDay: boolean;
        isRideType: boolean;
        oneWayMultiplier: number;
        twoWayMultiplier: number;
        dayStartTime: string;
        nightStartTime: string;
        perHourNightPrice: number;
      };
      commission: {
        id: string;
        type: CommissionType;
        value: number;
        description: string;
      };
      activeTaxes: Array<{
        id: string;
        name: string;
        percentage: number;
        description: string;
      }>;
      summary: {
        totalTaxPercentage: number;
        estimatedCommissionRange: {
          min: number;
          max: number;
        };
        estimatedTaxRange: {
          min: number;
          max: number;
        };
      };
    }>;
    total: number;
  }> {
    const { limit = 20, offset = 0, serviceTypeId, type, serviceName } = query;
    
    // Build query for commission rules with service types
    const queryBuilder = this.commissionRuleRepository
      .createQueryBuilder('commission')
      .leftJoinAndSelect('commission.serviceType', 'serviceType')
      .where('commission.status = :status', { status: DefaultStatus.ACTIVE })
      .andWhere('serviceType.status = :serviceStatus', { serviceStatus: DefaultStatus.ACTIVE });

    // Apply filters
    if (serviceTypeId) {
      queryBuilder.andWhere('commission.serviceTypeId = :serviceTypeId', { serviceTypeId });
    }

    if (type) {
      queryBuilder.andWhere('commission.type = :type', { type });
    }

    if (serviceName) {
      queryBuilder.andWhere('serviceType.name ILIKE :serviceName', { serviceName: `%${serviceName}%` });
    }

    // Get paginated results
    const [commissionRules, total] = await queryBuilder
      .orderBy('serviceType.name', 'ASC')
      .addOrderBy('commission.createdAt', 'DESC')
      .take(limit)
      .skip(offset)
      .getManyAndCount();

    // Get all active taxes (same for all commissions)
    const activeTaxes = await this.taxMasterRepository.find({
      where: { status: DefaultStatus.ACTIVE },
      select: ['id', 'name', 'percentage', 'description']
    });

    const totalTaxPercentage = activeTaxes.reduce((sum, tax) => sum + Number(tax.percentage || 0), 0);

    // Transform data for driver consumption
    const data = commissionRules.map(rule => {
      const serviceType = rule.serviceType;
      const commissionValue = Number(rule.value || 0);
      const baseFare = Number(serviceType.baseFare || 0);
      
      // Calculate estimated commission range based on typical fare ranges
      let estimatedCommissionRange = { min: 0, max: 0 };
      let estimatedTaxRange = { min: 0, max: 0 };
      
      if (rule.type === CommissionType.PERCENTAGE) {
        // For percentage: calculate based on typical fare range (₹100-₹2000)
        const minFare = Math.max(baseFare, 100);
        const maxFare = Math.max(baseFare * 4, 2000);
        
        estimatedCommissionRange.min = Math.round((minFare * commissionValue / 100) * 100) / 100;
        estimatedCommissionRange.max = Math.round((maxFare * commissionValue / 100) * 100) / 100;
        
        estimatedTaxRange.min = Math.round((estimatedCommissionRange.min * totalTaxPercentage / 100) * 100) / 100;
        estimatedTaxRange.max = Math.round((estimatedCommissionRange.max * totalTaxPercentage / 100) * 100) / 100;
      } else {
        // For fixed: commission is always the same
        estimatedCommissionRange.min = commissionValue;
        estimatedCommissionRange.max = commissionValue;
        
        const taxAmount = Math.round((commissionValue * totalTaxPercentage / 100) * 100) / 100;
        estimatedTaxRange.min = taxAmount;
        estimatedTaxRange.max = taxAmount;
      }

      return {
        commissionId: rule.commissionId,
        serviceType: {
          id: serviceType.id,
          name: serviceType.name,
          description: serviceType.description || '',
          icon: serviceType.icon || '',
          baseFare: Number(serviceType.baseFare || 0),
          isHour: serviceType.isHour || false,
          isDay: serviceType.isDay || false,
          isRideType: serviceType.isRideType || false,
          oneWayMultiplier: Number(serviceType.oneWayMultiplier || 1),
          twoWayMultiplier: Number(serviceType.twoWayMultiplier || 1.8),
          dayStartTime: serviceType.dayStartTime || '06:00:00',
          nightStartTime: serviceType.nightStartTime || '22:00:00',
          perHourNightPrice: Number(serviceType.perHourNightPrice || 0)
        },
        commission: {
          id: rule.id,
          type: rule.type,
          value: commissionValue,
          description: rule.type === CommissionType.PERCENTAGE 
            ? `${commissionValue}% of ride fare`
            : `₹${commissionValue} fixed per ride`
        },
        activeTaxes: activeTaxes.map(tax => ({
          id: tax.id,
          name: tax.name,
          percentage: Number(tax.percentage || 0),
          description: tax.description || ''
        })),
        summary: {
          totalTaxPercentage: Math.round(totalTaxPercentage * 100) / 100,
          estimatedCommissionRange,
          estimatedTaxRange
        }
      };
    });

    return { data, total };
  }

  private async generateCommissionId(): Promise<string> {
    const count = await this.commissionRuleRepository.count();
    return `COM-${String(count + 1).padStart(3, '0')}`;
  }


  private async clearCommissionCache(ruleId?: string): Promise<void> {
    const patterns: string[] = ['commission_rules:*'];

    if (ruleId) {
      patterns.push(`commission_rule:${ruleId}`);
    }

    for (const pattern of patterns) {
      const keys: string[] = await this.cacheService.getKeys(pattern);
      for (const key of keys) {
        await this.cacheService.del(key);
      }
    }
  }
}

