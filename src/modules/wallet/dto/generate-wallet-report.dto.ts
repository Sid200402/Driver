/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { IsString, IsOptional, IsEnum, IsArray, IsDateString } from 'class-validator';
import { WalletTransactionType } from '../../../shared/enums/wallet-transaction-type.enum';

export class GenerateWalletReportDto {
  @IsEnum(['today', 'date', 'dateRange'])
  dateFilter: 'today' | 'date' | 'dateRange';

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsArray()
  @IsEnum(WalletTransactionType, { each: true })
  transactionType?: WalletTransactionType[];

  @IsEnum(['excel', 'pdf'])
  exportFormat: 'excel' | 'pdf';

  @IsOptional()
  @IsString()
  accountId?: string;
}