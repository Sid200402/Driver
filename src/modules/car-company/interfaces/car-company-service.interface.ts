/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { DefaultStatus } from '../../../shared/enums/status.enum';
import { CreateCarCompanyDto } from '../dto/create-car-company.dto';
import { QueryCarCompanyDto } from '../dto/query-car-company.dto';
import { UpdateCarCompanyDto } from '../dto/update-car-company.dto';
import { CarCompany } from '../entities/car-company.entity';

export interface ICarCompanyService {
  create(createDto: CreateCarCompanyDto): Promise<CarCompany>;
  findAll(query: QueryCarCompanyDto): Promise<[CarCompany[], number]>;
  findOne(id: string): Promise<CarCompany>;
  update(id: string, updateDto: UpdateCarCompanyDto): Promise<CarCompany>;
  updateStatus(id: string, status: DefaultStatus): Promise<CarCompany>;
  remove(id: string): Promise<void>;
}
