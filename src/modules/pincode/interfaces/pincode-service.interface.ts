/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { PaginatedResult } from '../../../core/interfaces/paginated-result.interface';
import { DefaultStatus } from '../../../shared/enums/status.enum';
import { CreatePincodeDto } from '../dto/create-pincode.dto';
import { QueryPincodeDto } from '../dto/query-pincode.dto';
import { UpdatePincodeDto } from '../dto/update-pincode.dto';
import { Pincode } from '../entities/pincode.entity';

export interface IPincodeService {
  create(createPincodeDto: CreatePincodeDto, createdBy?: string): Promise<Pincode>;
  findAll(query: QueryPincodeDto): Promise<PaginatedResult<Pincode>>;
  findOne(id: string): Promise<Pincode>;
  findByPincode(pincode: string): Promise<Pincode>;
  update(id: string, updatePincodeDto: UpdatePincodeDto, updatedBy?: string): Promise<Pincode>;
  status(id: string, status: DefaultStatus, updatedBy: string): Promise<Pincode>;
}
