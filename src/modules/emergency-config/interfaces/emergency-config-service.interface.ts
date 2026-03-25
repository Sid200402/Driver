/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import type { PaginatedResult } from '../../../core/interfaces/paginated-result.interface';
import { DefaultStatus } from '../../../shared/enums/status.enum';
import type { CreateEmergencyConfigDto } from '../dto/create-emergency-config.dto';
import type { QueryEmergencyConfigDto } from '../dto/query-emergency-config.dto';
import type { UpdateEmergencyConfigDto } from '../dto/update-emergency-config.dto';
import type { EmergencyConfig } from '../entities/emergency-config.entity';

export interface IEmergencyConfigService {
  create(createDto: CreateEmergencyConfigDto): Promise<EmergencyConfig>;
  findAll(query: QueryEmergencyConfigDto): Promise<PaginatedResult<EmergencyConfig>>;
  findOne(id: string): Promise<EmergencyConfig>;
  update(id: string, updateDto: UpdateEmergencyConfigDto): Promise<EmergencyConfig>;
  status(id: string, status: DefaultStatus, updatedBy: string): Promise<EmergencyConfig>;
}


