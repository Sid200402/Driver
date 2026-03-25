/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import type { PaginatedResult } from '../../../core/interfaces/paginated-result.interface';
import type { QueryStaffDetailDto } from '../dto/query-staff-detail.dto';
import type { UpdateStaffDetailDto } from '../dto/update-staff-detail.dto';
import type { StaffDetail } from '../entities/staff-detail.entity';

export abstract class IStaffDetailsService {
  abstract findAll(
    query: QueryStaffDetailDto,
  ): Promise<PaginatedResult<StaffDetail>>;
  abstract findOne(id: string): Promise<StaffDetail>;
  abstract update(
    id: string,
    updateStaffDetailDto: UpdateStaffDetailDto,
  ): Promise<StaffDetail>;
  abstract updateStatus(id: string, status: string, updatedBy: string): Promise<StaffDetail>;
  abstract remove(id: string): Promise<void>;
}


