/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */


import { DefaultStatus } from '../../../shared/enums/status.enum';
import type { CreateTaxMasterDto } from '../dto/create-tax-master.dto';
import type { QueryTaxMasterDto } from '../dto/query-tax-master.dto';
import type { UpdateTaxMasterDto } from '../dto/update-tax-master.dto';
import type { TaxMaster } from '../entities/tax-master.entity';

export interface ITaxMasterService {
  create(createDto: CreateTaxMasterDto): Promise<TaxMaster>;
  findAll(query: QueryTaxMasterDto): Promise<{ data: TaxMaster[]; count: number }>;
  findOne(id: string): Promise<TaxMaster>;
  update(id: string, updateDto: UpdateTaxMasterDto, updatedBy: string): Promise<TaxMaster>;
  status(id: string, status: DefaultStatus, updatedBy: string): Promise<TaxMaster>;
  getStats(): Promise<{
    totalTaxRules: number;
    activeRules: number;
    totalTaxCollectedMTD: number;
    avgTaxRate: number;
  }>;
  findAllForPublic(query: QueryTaxMasterDto): Promise<{ data: TaxMaster[]; count: number }>;
}


