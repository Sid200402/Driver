/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */


import type { DefaultStatus } from '../../../shared/enums/status.enum';
import type { CreateVehicleTypeDto } from '../dto/create-vehicle-type.dto';
import type { QueryVehicleTypeDto } from '../dto/query-vehicle-type.dto';
import type { UpdateVehicleTypeDto } from '../dto/update-vehicle-type.dto';
import type { VehicleType } from '../entities/vehicle-type.entity';

export abstract class IVehicleTypesService {
  abstract create(createVehicleTypeDto: CreateVehicleTypeDto): Promise<VehicleType>;
  abstract findAll(query: QueryVehicleTypeDto): Promise<{ data: VehicleType[]; count: number }>;
  abstract findOne(id: string): Promise<VehicleType>;
  abstract update(id: string, updateVehicleTypeDto: UpdateVehicleTypeDto): Promise<VehicleType>;
  abstract status(id: string, status: DefaultStatus, updatedBy: string): Promise<VehicleType>;
  abstract updateTransmissions(vehicleTypeId: string, transmissionTypeIds: string[]): Promise<void>;
}

