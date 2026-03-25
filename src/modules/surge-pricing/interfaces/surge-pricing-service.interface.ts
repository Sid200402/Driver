/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { CreateSurgePricingDto } from '../dto/create-surge-pricing.dto';
import { UpdateSurgePricingDto } from '../dto/update-surge-pricing.dto';
import { QuerySurgePricingDto } from '../dto/query-surge-pricing.dto';
import { BulkUpdateStatusDto, BulkDeleteDto } from '../dto/bulk-operations.dto';
import { SurgePricing, SurgeStatus } from '../entities/surge-pricing.entity';

export interface ISurgePricingService {
  create(createDto: CreateSurgePricingDto): Promise<SurgePricing>;
  findAll(query: QuerySurgePricingDto): Promise<[SurgePricing[], number]>;
  findById(id: string): Promise<SurgePricing>;
  update(id: string, updateDto: UpdateSurgePricingDto): Promise<SurgePricing>;
  delete(id: string): Promise<void>;
  hardDelete(id: string): Promise<void>;
  activate(id: string): Promise<SurgePricing>;
  deactivate(id: string): Promise<SurgePricing>;
  bulkUpdateStatus(bulkUpdateDto: BulkUpdateStatusDto): Promise<void>;
  bulkDelete(bulkDeleteDto: BulkDeleteDto): Promise<void>;
  getActiveSurgeByLocation(location: string): Promise<SurgePricing | null>;
  calculateSurgePrice(basePrice: number, location: string): Promise<number>;
}

