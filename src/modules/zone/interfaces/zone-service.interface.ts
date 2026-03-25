/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { CreateZoneDto } from '../dto/create-zone.dto';
import { UpdateZoneDto } from '../dto/update-zone.dto';
import { QueryZoneDto } from '../dto/query-zone.dto';
import { DefaultStatus } from '../../../shared/enums/status.enum';
import { Zone } from '../entities/zone.entity';

export interface IZoneService {
  getStats(): Promise<any>;
  create(createDto: CreateZoneDto, userId: string): Promise<Zone>;
  findAll(query?: QueryZoneDto): Promise<[Zone[], number]>;
  findById(id: string): Promise<Zone>;
  update(id: string, updateDto: UpdateZoneDto, userId: string): Promise<Zone>;
  updateStatus(id: string, status: DefaultStatus, userId: string): Promise<Zone>;
  delete(id: string, hard?: boolean): Promise<void>;
  findByCode(code: string): Promise<Zone | null>;
  findZoneByCoordinates(lat: number, lng: number): Promise<Zone | null>;
  getZonePricing(zoneId: string): Promise<{ basePricePerKm: number; minimumFare: number }>;
}

