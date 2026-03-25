/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import type { DefaultStatus } from '../../../shared/enums/status.enum';
import type { CreateServiceTypeDto, UpdateServiceTypeDto } from '../dto/service-type.dto';
import type { QueryServiceTypeDto } from '../dto/query-service-type.dto';
import type { ServiceType } from '../entities/service-type.entity';
import type { PaginatedResult } from '../../../core/interfaces/paginated-result.interface';

export interface IServiceTypesService {
  create(createDto: CreateServiceTypeDto): Promise<ServiceType>;
  findAll(query: QueryServiceTypeDto): Promise<PaginatedResult<ServiceType>>;
  findOne(id: string): Promise<ServiceType>;
  update(id: string, updateDto: UpdateServiceTypeDto): Promise<ServiceType>;
  status(id: string, status: DefaultStatus, updatedBy: string): Promise<ServiceType>;
  getServiceTypeStats(): Promise<{ totalServices: number; activeServices: number; avgBaseFare: number }>;
  getVehicleTypesByServiceType(serviceTypeId: string): Promise<{ data: any[] }>;
}
