/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import type { PaginatedResult } from '../../../core/interfaces/paginated-result.interface';
import type { DefaultStatus } from '../../../shared/enums/status.enum';
import type { CommissionType } from '../../../shared/enums/commission.enum';
import type { CreateCommissionRuleDto } from '../dto/create-commission-rule.dto';
import type { QueryCommissionRuleDto } from '../dto/query-commission-rule.dto';
import type { QueryDriverCommissionListDto } from '../dto/query-driver-commission-list.dto';
import type { UpdateCommissionRuleDto } from '../dto/update-commission-rule.dto';
import type { CalculateCommissionDto } from '../dto/calculate-commission.dto';
import type { CommissionRule } from '../entities/commission-rule.entity';

export abstract class ICommissionMasterService {
  abstract create(createDto: CreateCommissionRuleDto): Promise<CommissionRule>;
  abstract findAll(query: QueryCommissionRuleDto): Promise<PaginatedResult<CommissionRule>>;
  abstract findOne(id: string): Promise<CommissionRule>;
  abstract update(id: string, updateDto: UpdateCommissionRuleDto): Promise<CommissionRule>;
  abstract status(id: string, status: DefaultStatus, updatedBy: string): Promise<CommissionRule>;
  abstract calculateCommission(dto: CalculateCommissionDto): Promise<{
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
  }>;
  abstract getDriverCommissionList(query: QueryDriverCommissionListDto): Promise<{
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
  }>;
  abstract getStats(): Promise<{
    totalRules: number;
    activeRules: number;
    totalCommissionMTD: number;
    avgCommissionRate: number;
  }>;
}

