/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { PaginatedResult } from '../../../core/interfaces/paginated-result.interface';
import { DefaultStatus } from '../../../shared/enums/status.enum';
import { CreateBannerCategoryDto } from '../dto/create-banner-category.dto';
import { QueryBannerCategoryDto } from '../dto/query-banner-category.dto';
import { UpdateBannerCategoryDto } from '../dto/update-banner-category.dto';
import { BannerCategory } from '../entities/banner-category.entity';

export interface IBannerCategoriesService {
  create(createDto: CreateBannerCategoryDto): Promise<BannerCategory>;
  findAll(query: QueryBannerCategoryDto): Promise<PaginatedResult<BannerCategory>>;
  findOne(id: string): Promise<BannerCategory>;
  update(id: string, updateDto: UpdateBannerCategoryDto): Promise<BannerCategory>;
  status(id: string, status: DefaultStatus, updatedBy: string): Promise<BannerCategory>;
}
