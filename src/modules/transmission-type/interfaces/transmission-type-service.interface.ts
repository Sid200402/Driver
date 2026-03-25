/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import type { PaginatedResult } from '../../../core/interfaces/paginated-result.interface';
import { DefaultStatus } from '../../../shared/enums/status.enum';
import type { CreateTransmissionTypeDto } from '../dto/create-transmission-type.dto';
import type { QueryTransmissionTypeDto } from '../dto/query-transmission-type.dto';
import type { UpdateTransmissionTypeDto } from '../dto/update-transmission-type.dto';
import type { TransmissionType } from '../entities/transmission-type.entity';

export interface ITransmissionTypeService {
  create(createDto: CreateTransmissionTypeDto): Promise<TransmissionType>;
  findAll(query: QueryTransmissionTypeDto): Promise<PaginatedResult<TransmissionType>>;
  findOne(id: string): Promise<TransmissionType>;
  update(id: string, updateDto: UpdateTransmissionTypeDto): Promise<TransmissionType>;
  status(id: string, status: DefaultStatus, updatedBy: string): Promise<TransmissionType>;
}


