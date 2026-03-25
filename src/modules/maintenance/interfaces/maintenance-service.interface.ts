/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import type { PaginatedResult } from '../../../core/interfaces/paginated-result.interface';
import type { CreateMaintenanceHistoryDto, UpdateMaintenanceHistoryDto } from '../dto/maintenance-history.dto';
import type { CreateMaintenanceDto, UpdateMaintenanceConfigDto } from '../dto/maintenance-config.dto';
import type { QueryMaintenanceDto } from '../dto/query-maintenance.dto';
import type { MaintenanceConfig } from '../entities/maintenance.entity';
import type { MaintenanceHistory } from '../entities/maintenanceHistory.entity';

export abstract class IMaintenanceService {
  // Config methods
  abstract getMaintenanceConfig(): Promise<MaintenanceConfig>;
  abstract updateMaintenanceConfig(updateDto: UpdateMaintenanceConfigDto, updatedBy: string): Promise<MaintenanceConfig>;
  abstract enableMaintenance(createDto: CreateMaintenanceDto, createdBy: string): Promise<{ config: MaintenanceConfig; history: MaintenanceHistory }>;
  abstract disableMaintenance(updatedBy: string): Promise<{ config: MaintenanceConfig; history: MaintenanceHistory }>;
  
  // History methods
  abstract createMaintenanceHistory(createDto: CreateMaintenanceHistoryDto, createdBy: string): Promise<MaintenanceHistory>;
  abstract findAllMaintenanceHistory(query: QueryMaintenanceDto): Promise<PaginatedResult<MaintenanceHistory>>;
  abstract findMaintenanceHistoryById(id: string): Promise<MaintenanceHistory>;
  abstract updateMaintenanceHistory(id: string, updateDto: UpdateMaintenanceHistoryDto, updatedBy: string): Promise<MaintenanceHistory>;
  abstract removeMaintenanceHistory(id: string): Promise<void>;
}