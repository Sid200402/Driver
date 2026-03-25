/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import type { PaginatedResult } from '../../../core/interfaces/paginated-result.interface';
import { DefaultStatus } from '../../../shared/enums/status.enum';
import type { CreateSerialNumberDto } from '../dto/create-serial-number.dto';
import type { QuerySerialNumberDto } from '../dto/query-serial-number.dto';
import type { UpdateSerialNumberDto } from '../dto/update-serial-number.dto';
import type { SerialNumber } from '../entities/serial-number.entity';

export interface ISerialNumberService {
  create(createDto: CreateSerialNumberDto): Promise<SerialNumber>;
  findAll(query: QuerySerialNumberDto): Promise<PaginatedResult<SerialNumber>>;
  findOne(id: string): Promise<SerialNumber>;
  update(id: string, updateDto: UpdateSerialNumberDto): Promise<SerialNumber>;
  status(id: string, status: DefaultStatus, updatedBy: string): Promise<SerialNumber>;
  generateSerial(moduleName: string): Promise<string>;
}


