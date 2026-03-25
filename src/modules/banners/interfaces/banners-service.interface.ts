/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { PaginatedResult } from '../../../core/interfaces/paginated-result.interface';
import { DefaultStatus } from '../../../shared/enums/status.enum';
import { CreateBannerDto } from '../dto/create-banner.dto';
import { QueryBannerDto } from '../dto/query-banner.dto';
import { UpdateBannerDto } from '../dto/update-banner.dto';
import { Banner } from '../entities/banner.entity';

export interface IBannersService {
  create(createDto: CreateBannerDto): Promise<Banner>;
  findAll(query: QueryBannerDto): Promise<PaginatedResult<Banner>>;
  findOne(id: string): Promise<Banner>;
  findByCategory(categoryId: string): Promise<Banner[]>;
  update(id: string, updateDto: UpdateBannerDto): Promise<Banner>;
  status(id: string, status: DefaultStatus, updatedBy: string): Promise<Banner>;
}
