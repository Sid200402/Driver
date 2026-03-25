/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Brackets } from 'typeorm';
import { CacheService } from '../../core/services/cache.service';
import { MESSAGE_CODES } from '../../shared/constants/message-codes';
import { MessageType } from '../../shared/enums/message-type.enum';
import { DefaultStatus } from '../../shared/enums/status.enum';
import { CustomException } from '../../shared/exceptions/custom.exception';
import { CreateVehicleTypeDto } from './dto/create-vehicle-type.dto';
import { QueryVehicleTypeDto } from './dto/query-vehicle-type.dto';
import { UpdateVehicleTypeDto } from './dto/update-vehicle-type.dto';
import { VehicleType } from './entities/vehicle-type.entity';
import { VehicleTypeTransmission } from './entities/vehicle-type-transmission.entity';
import { IVehicleTypesService } from './interfaces/vehicle-types-service.interface';

@Injectable()
export class VehicleTypesService implements IVehicleTypesService {
  private readonly CACHE_TTL = 300;

  constructor(
    @InjectRepository(VehicleType)
    private readonly vehicleTypeRepository: Repository<VehicleType>,
    @InjectRepository(VehicleTypeTransmission)
    private readonly vehicleTypeTransmissionRepository: Repository<VehicleTypeTransmission>,
    private readonly cacheService: CacheService,
  ) { }

  private async invalidateCache(): Promise<void> {
    const patterns = ['vehicle-type:*', 'vehicle-types:*'];
    await Promise.all(patterns.map(pattern =>
      this.cacheService.getKeys(pattern).then(keys =>
        Promise.all(keys.map(key => this.cacheService.del(key)))
      )
    ));
  }

  async create(createVehicleTypeDto: CreateVehicleTypeDto): Promise<VehicleType> {
    const existingVehicleType = await this.vehicleTypeRepository.findOne({
      where: { name: createVehicleTypeDto.name },
    });
    if (existingVehicleType) {
      throw new CustomException(
        MESSAGE_CODES.VEHICLE_TYPE_NAME_DUPLICATE,
        MessageType.ERROR,
        HttpStatus.CONFLICT,
      );
    }

    if (createVehicleTypeDto.minSeats > createVehicleTypeDto.maxSeats) {
      throw new CustomException(
        MESSAGE_CODES.VEHICLE_TYPE_INVALID_SEATS,
        MessageType.ERROR,
        HttpStatus.BAD_REQUEST,
      );
    }

    const { transmissionTypeIds, ...vehicleTypeData } = createVehicleTypeDto;
    const vehicleType = this.vehicleTypeRepository.create(vehicleTypeData);
    const result = await this.vehicleTypeRepository.save(vehicleType);

    if (transmissionTypeIds?.length) {
      const transmissions = transmissionTypeIds.map(transmissionTypeId =>
        this.vehicleTypeTransmissionRepository.create({ vehicleTypeId: result.id, transmissionTypeId })
      );
      await this.vehicleTypeTransmissionRepository.save(transmissions);
    }

    await this.invalidateCache();
    return result;
  }

  async findAll(query: QueryVehicleTypeDto): Promise<{ data: VehicleType[]; count: number }> {
    const cacheKey = `vehicle-types:${JSON.stringify(query)}`;
    let result = await this.cacheService.get<{ data: VehicleType[]; count: number }>(cacheKey);

    if (!result) {
      const { limit = 10, offset = 0, keyword } = query;
      const queryBuilder = this.vehicleTypeRepository
        .createQueryBuilder('vehicleType')
        .leftJoinAndSelect('vehicleType.transmissions', 'vtt')
        .leftJoinAndSelect('vtt.transmissionType', 'transmissionType')
        .select([
          'vehicleType.id',
          'vehicleType.name',
          'vehicleType.icon',
          'vehicleType.fare',
          'vehicleType.minSeats',
          'vehicleType.maxSeats',
          'vehicleType.description',
          'vehicleType.status',
          'vehicleType.createdAt',
          'vehicleType.updatedAt',
          'vtt.id',
          'vtt.transmissionTypeId',
          'transmissionType.id',
          'transmissionType.type',
          'transmissionType.fare',
          'transmissionType.status'
        ]);

      if (keyword) {
        queryBuilder.andWhere(new Brackets(qb => {
          qb.where('vehicleType.name LIKE :keyword', { keyword: `%${keyword}%` })
            .orWhere('vehicleType.description LIKE :keyword', { keyword: `%${keyword}%` });
        }));
      }

      if (query.status) {
        queryBuilder.andWhere('vehicleType.status = :status', { status: query.status });
      }

      const [data, count] = await queryBuilder
        .take(limit)
        .skip(offset)
        .getManyAndCount();

      result = { data, count };
      await this.cacheService.set(cacheKey, result, this.CACHE_TTL);
    }

    return result;
  }

  async findOne(id: string): Promise<VehicleType> {
    const cacheKey = `vehicle-type:${id}`;
    let vehicleType = await this.cacheService.get<VehicleType>(cacheKey);

    if (!vehicleType) {
      vehicleType = await this.vehicleTypeRepository
        .createQueryBuilder('vehicleType')
        .leftJoinAndSelect('vehicleType.transmissions', 'vtt')
        .leftJoinAndSelect('vtt.transmissionType', 'transmissionType')
        .where('vehicleType.id = :id', { id })
        .getOne();
      if (!vehicleType) {
        throw new CustomException(
          MESSAGE_CODES.VEHICLE_TYPE_NOT_FOUND,
          MessageType.ERROR,
          HttpStatus.NOT_FOUND,
        );
      }
      await this.cacheService.set(cacheKey, vehicleType, this.CACHE_TTL);
    }

    return vehicleType;
  }

  async update(id: string, updateVehicleTypeDto: UpdateVehicleTypeDto): Promise<VehicleType> {
    const vehicleType = await this.vehicleTypeRepository.findOne({ where: { id } });
    if (!vehicleType) {
      throw new CustomException(
        MESSAGE_CODES.VEHICLE_TYPE_NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    if (updateVehicleTypeDto.name && updateVehicleTypeDto.name !== vehicleType.name) {
      const existingVehicleType = await this.vehicleTypeRepository.findOne({
        where: { name: updateVehicleTypeDto.name },
      });
      if (existingVehicleType && existingVehicleType.id !== id) {
        throw new CustomException(
          MESSAGE_CODES.VEHICLE_TYPE_NAME_DUPLICATE,
          MessageType.ERROR,
          HttpStatus.CONFLICT,
        );
      }
    }

    const minSeats = updateVehicleTypeDto.minSeats ?? vehicleType.minSeats;
    const maxSeats = updateVehicleTypeDto.maxSeats ?? vehicleType.maxSeats;
    if (minSeats > maxSeats) {
      throw new CustomException(
        MESSAGE_CODES.VEHICLE_TYPE_INVALID_SEATS,
        MessageType.ERROR,
        HttpStatus.BAD_REQUEST,
      );
    }

    const { transmissionTypeIds, ...vehicleTypeData } = updateVehicleTypeDto;
    Object.assign(vehicleType, vehicleTypeData);
    const result = await this.vehicleTypeRepository.save(vehicleType);

    if (transmissionTypeIds !== undefined) {
      await this.vehicleTypeTransmissionRepository.delete({ vehicleTypeId: id });
      if (transmissionTypeIds.length) {
        const transmissions = transmissionTypeIds.map(transmissionTypeId =>
          this.vehicleTypeTransmissionRepository.create({ vehicleTypeId: id, transmissionTypeId })
        );
        await this.vehicleTypeTransmissionRepository.save(transmissions);
      }
    }

    await this.invalidateCache();
    return result;
  }

  async status(id: string, status: DefaultStatus, updatedBy: string): Promise<VehicleType> {
    const vehicleType = await this.vehicleTypeRepository.findOne({ where: { id } });
    if (!vehicleType) {
      throw new CustomException(
        MESSAGE_CODES.VEHICLE_TYPE_NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    vehicleType.status = status;
    vehicleType.updatedBy = updatedBy;
    const result = await this.vehicleTypeRepository.save(vehicleType);
    await this.invalidateCache();
    return result;
  }

  async updateTransmissions(vehicleTypeId: string, transmissionTypeIds: string[]): Promise<void> {
    const vehicleType = await this.vehicleTypeRepository.findOne({ where: { id: vehicleTypeId } });
    if (!vehicleType) {
      throw new CustomException(
        MESSAGE_CODES.VEHICLE_TYPE_NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    await this.vehicleTypeTransmissionRepository.delete({ vehicleTypeId });

    if (transmissionTypeIds.length) {
      const transmissions = transmissionTypeIds.map(transmissionTypeId =>
        this.vehicleTypeTransmissionRepository.create({ vehicleTypeId, transmissionTypeId })
      );
      await this.vehicleTypeTransmissionRepository.save(transmissions);
    }

    await this.invalidateCache();
  }
}

