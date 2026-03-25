/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { PaginatedResult } from '../../core/interfaces/paginated-result.interface';
import { CacheService } from '../../core/services/cache.service';
import { QueryBuilderService, QueryConfig } from '../../core/services/query-builder.service';
import { MESSAGE_CODES } from '../../shared/constants/message-codes';
import { QueryBaseDto } from '../../shared/dto/query-base.dto';
import { MessageType } from '../../shared/enums/message-type.enum';
import { DefaultStatus } from '../../shared/enums/status.enum';
import { ServiceAvailability } from '../../shared/enums/service-availability.enum';
import { CustomException } from '../../shared/exceptions/custom.exception';
import type { CreateServiceTypeDto, UpdateServiceTypeDto } from './dto/service-type.dto';
import type { QueryServiceTypeDto } from './dto/query-service-type.dto';
import { ServiceType } from './entities/service-type.entity';
import { ServiceTypeCity } from './entities/service-type-city.entity';
import { ServiceTypeVehicle } from './entities/service-type-vehicle.entity';
import { TransmissionType } from '../transmission-type/entities/transmission-type.entity';
import { VehicleTypeTransmission } from '../vehicle-types/entities/vehicle-type-transmission.entity';
import { IServiceTypesService } from './interfaces/service-types-service.interface';

@Injectable()
export class ServiceTypesService implements IServiceTypesService {
  private readonly queryConfig: QueryConfig<ServiceType> = {
    alias: 'serviceType',
    searchFields: ['name', 'description'],
    sortableFields: ['createdAt', 'updatedAt', 'name', 'baseFare'],
    defaultSortField: 'name',
    customFilters: (qb, query: QueryBaseDto) => {
      const serviceQuery = query as QueryServiceTypeDto;
      if (serviceQuery.status?.length) {
        qb.andWhere('serviceType.status IN (:...status)', { status: serviceQuery.status });
      }
      if (serviceQuery.name?.length) {
        qb.andWhere('serviceType.name IN (:...name)', { name: serviceQuery.name });
      }
      if (serviceQuery.availability?.length) {
        qb.andWhere('serviceType.availability IN (:...availability)', { availability: serviceQuery.availability });
      }
    },
  };

  constructor(
    @InjectRepository(ServiceType)
    private readonly serviceTypeRepository: Repository<ServiceType>,
    @InjectRepository(ServiceTypeCity)
    private readonly serviceTypeCityRepository: Repository<ServiceTypeCity>,
    @InjectRepository(ServiceTypeVehicle)
    private readonly serviceTypeVehicleRepository: Repository<ServiceTypeVehicle>,
    @InjectRepository(TransmissionType)
    private readonly transmissionTypeRepository: Repository<TransmissionType>,
    @InjectRepository(VehicleTypeTransmission)
    private readonly vehicleTypeTransmissionRepository: Repository<VehicleTypeTransmission>,
    private readonly cacheService: CacheService,
    private readonly queryBuilderService: QueryBuilderService,
  ) { }


  async create(createDto: CreateServiceTypeDto): Promise<ServiceType> {
    const existingServiceType = await this.serviceTypeRepository.findOne({
      where: { name: createDto.name }
    });

    if (existingServiceType) {
      throw new CustomException(
        MESSAGE_CODES.VALIDATION_ERROR,
        MessageType.ERROR,
        HttpStatus.BAD_REQUEST,
      );
    }

    const serviceTypeId = await this.generateServiceTypeId();
    const { cityIds, vehicleTypeIds, ...serviceTypeData } = createDto;

    const serviceType = this.serviceTypeRepository.create({
      ...serviceTypeData,
      serviceTypeId,
      baseFare: serviceTypeData.baseFare ?? 0,
      cancellationFee: serviceTypeData.cancellationFee ?? 0,
      oneWayMultiplier: serviceTypeData.oneWayMultiplier ?? 1.0,
      twoWayMultiplier: serviceTypeData.twoWayMultiplier ?? 1.8,
    });

    const savedServiceType = await this.serviceTypeRepository.save(serviceType);

    if (createDto.availability === ServiceAvailability.SPECIFIC_CITIES && cityIds?.length) {
      const serviceTypeCities = cityIds.map(cityId =>
        this.serviceTypeCityRepository.create({
          serviceTypeId: savedServiceType.id,
          cityId
        })
      );
      await this.serviceTypeCityRepository.save(serviceTypeCities);
    }

    if (vehicleTypeIds?.length) {
      const serviceTypeVehicles = vehicleTypeIds.map(vehicleTypeId =>
        this.serviceTypeVehicleRepository.create({
          serviceTypeId: savedServiceType.id,
          vehicleTypeId
        })
      );
      await this.serviceTypeVehicleRepository.save(serviceTypeVehicles);
    }

    await this.clearServiceTypeCache(savedServiceType.id);
    return savedServiceType;
  }

  async findAll(query: QueryServiceTypeDto): Promise<PaginatedResult<ServiceType>> {
    const cacheKey = `serviceType:${JSON.stringify(query)}`;
    const cached = await this.cacheService.get<PaginatedResult<ServiceType>>(cacheKey);

    if (cached) {
      return cached;
    }

    const { limit = 10, offset = 0 } = query;
    const queryBuilder = this.queryBuilderService.buildQuery(
      this.serviceTypeRepository,
      query as QueryBaseDto,
      this.queryConfig,
    );

    queryBuilder.leftJoinAndSelect('serviceType.serviceTypeVehicles', 'serviceTypeVehicles')
      .leftJoinAndSelect('serviceTypeVehicles.vehicleType', 'vehicleType');

    const result = await this.queryBuilderService.paginate(
      queryBuilder,
      offset,
      limit,
    );
    await this.cacheService.set(cacheKey, result, 300);

    return result;
  }

  async findOne(id: string): Promise<ServiceType> {
    const cacheKey = `serviceType:${id}`;
    const cached = await this.cacheService.get<ServiceType>(cacheKey);

    if (cached) {
      return cached;
    }

    const serviceType = await this.serviceTypeRepository.findOne({
      where: { id },
      relations: ['serviceTypeVehicles', 'serviceTypeVehicles.vehicleType'],
    });
    if (!serviceType) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    await this.cacheService.set(cacheKey, serviceType, 300);
    return serviceType;
  }

  private async generateServiceTypeId(): Promise<string> {
    const count = await this.serviceTypeRepository.count();
    return `SRV${String(count + 1).padStart(3, '0')}`;
  }

  async update(id: string, updateDto: UpdateServiceTypeDto): Promise<ServiceType> {
    const serviceType = await this.serviceTypeRepository.findOne({ where: { id } });
    if (!serviceType) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    if (updateDto.name && updateDto.name !== serviceType.name) {
      const existingServiceType = await this.serviceTypeRepository.findOne({
        where: { name: updateDto.name }
      });

      if (existingServiceType) {
        throw new CustomException(
          MESSAGE_CODES.VALIDATION_ERROR,
          MessageType.ERROR,
          HttpStatus.BAD_REQUEST,
        );
      }
    }

    const { cityIds, vehicleTypeIds, ...serviceTypeData } = updateDto;
    Object.assign(serviceType, serviceTypeData);
    const updatedServiceType = await this.serviceTypeRepository.save(serviceType);

    if (updateDto.availability === ServiceAvailability.SPECIFIC_CITIES && cityIds) {
      await this.serviceTypeCityRepository.delete({ serviceTypeId: id });

      if (cityIds.length) {
        const serviceTypeCities = cityIds.map(cityId =>
          this.serviceTypeCityRepository.create({
            serviceTypeId: id,
            cityId
          })
        );
        await this.serviceTypeCityRepository.save(serviceTypeCities);
      }
    } else if (updateDto.availability === ServiceAvailability.ALL_REGIONS) {
      await this.serviceTypeCityRepository.delete({ serviceTypeId: id });
    }

    if (vehicleTypeIds) {
      await this.serviceTypeVehicleRepository.delete({ serviceTypeId: id });

      if (vehicleTypeIds.length) {
        const serviceTypeVehicles = vehicleTypeIds.map(vehicleTypeId =>
          this.serviceTypeVehicleRepository.create({
            serviceTypeId: id,
            vehicleTypeId
          })
        );
        await this.serviceTypeVehicleRepository.save(serviceTypeVehicles);
      }
    }

    await this.clearServiceTypeCache(id);
    return updatedServiceType;
  }

  async status(id: string, status: DefaultStatus, updatedBy: string): Promise<ServiceType> {
    const serviceType = await this.serviceTypeRepository.findOne({ where: { id } });
    if (!serviceType) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }
    serviceType.status = status;
    serviceType.updatedBy = updatedBy;
    const updated = await this.serviceTypeRepository.save(serviceType);
    await this.clearServiceTypeCache(id);
    return updated;
  }

  async getServiceTypeStats(): Promise<{
    totalServices: number;
    activeServices: number;
    avgBaseFare: number;
  }> {
    const cacheKey = 'serviceType:stats';
    const cached = await this.cacheService.get<any>(cacheKey);

    if (cached) {
      return cached;
    }

    const [totalServices, activeServices, avgBaseFareResult] = await Promise.all([
      this.serviceTypeRepository.count(),
      this.serviceTypeRepository.count({ where: { status: DefaultStatus.ACTIVE } }),
      this.serviceTypeRepository
        .createQueryBuilder('serviceType')
        .select('AVG(serviceType.baseFare)', 'avgBaseFare')
        .where('serviceType.status = :status', { status: DefaultStatus.ACTIVE })
        .getRawOne()
    ]);

    const stats = {
      totalServices,
      activeServices,
      avgBaseFare: parseFloat(avgBaseFareResult?.avgBaseFare || '0')
    };

    await this.cacheService.set(cacheKey, stats, 300);
    return stats;
  }

  async getVehicleTypesByServiceTypes(serviceTypeIds: string) {
    const idsArray = serviceTypeIds.split(',').map(id => id.trim());
    const cacheKey = `serviceType:${serviceTypeIds}:vehicles`;
    const cached = await this.cacheService.get<any>(cacheKey);

    if (cached) {
      return cached;
    }

    const data = await this.serviceTypeRepository
      .createQueryBuilder('st')
      .innerJoin('service_type_vehicles', 'stv', 'st.id = stv.serviceTypeId')
      .innerJoin('vehicle_types', 'vt', 'stv.vehicleTypeId = vt.id')
      .innerJoin('vehicle_type_transmissions', 'vtt', 'vt.id = vtt.vehicleTypeId')
      .innerJoin('transmission_types', 'tt', 'vtt.transmissionTypeId = tt.id')
      .select('st.id', 'serviceTypeId')
      .addSelect('st.serviceTypeId', 'serviceTypeCode')
      .addSelect('st.name', 'serviceTypeName')
      .addSelect('st.description', 'serviceTypeDescription')
      .addSelect('st.icon', 'serviceTypeIcon')
      .addSelect('st.baseFare', 'baseFare')
      .addSelect('vt.id', 'vehicleTypeId')
      .addSelect('vt.name', 'vehicleTypeName')
      .addSelect('vt.icon', 'vehicleTypeIcon')
      .addSelect('vt.minSeats', 'minSeats')
      .addSelect('vt.maxSeats', 'maxSeats')
      .addSelect('vt.description', 'vehicleTypeDescription')
      .addSelect('vt.fare', 'vehicleFare')
      .addSelect('tt.id', 'transmissionTypeId')
      .addSelect('tt.transmissionId', 'transmissionId')
      .addSelect('tt.type', 'transmissionType')
      .addSelect('tt.fare', 'transmissionFare')
      .where('st.id IN (:...ids)', { ids: idsArray })
      .andWhere('st.status = :stStatus', { stStatus: DefaultStatus.ACTIVE })
      .andWhere('vt.status = :vtStatus', { vtStatus: DefaultStatus.ACTIVE })
      .andWhere('tt.status = :ttStatus', { ttStatus: DefaultStatus.ACTIVE })
      .orderBy('st.name')
      .addOrderBy('vt.name')
      .addOrderBy('tt.type')
      .getRawMany();

    const response = { data };
    await this.cacheService.set(cacheKey, response, 300);
    return response;
  }

  async getVehicleTypesByServiceType(serviceTypeId: string) {
    const cacheKey = `serviceType:${serviceTypeId}:vehicles`;
    const cached = await this.cacheService.get<any>(cacheKey);

    if (cached) {
      return cached;
    }

    const serviceType = await this.serviceTypeRepository.findOne({
      where: { id: serviceTypeId },
    });

    if (!serviceType) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    const serviceTypeVehicles = await this.serviceTypeVehicleRepository.find({
      where: { serviceTypeId },
      relations: ['vehicleType'],
    });

    const data: any[] = [];
    for (const stv of serviceTypeVehicles) {
      const vehicleTransmissions = await this.vehicleTypeTransmissionRepository.find({
        where: { vehicleTypeId: stv.vehicleType.id },
        relations: ['transmissionType'],
      });

      for (const vt of vehicleTransmissions) {
        if (vt.transmissionType.status === DefaultStatus.ACTIVE) {
          const baseFare = Number(serviceType.baseFare) || 0;
          const vehicleFare = Number(stv.vehicleType.fare) || 0;
          const transmissionFare = Number(vt.transmissionType.fare) || 0;
          const fare = parseFloat((baseFare + vehicleFare + transmissionFare).toFixed(2));
          const estimatedTime = Math.floor(Math.random() * 17) + 4;

          data.push({
            serviceTypeId: serviceType.id,
            serviceTypeName: serviceType.name,
            vehicleTypeId: stv.vehicleType.id,
            vehicleTypeName: stv.vehicleType.name,
            transmissionTypeId: vt.transmissionType.id,
            transmissionTypeName: vt.transmissionType.type,
            icon: stv.vehicleType.icon,
            minSeats: stv.vehicleType.minSeats,
            maxSeats: stv.vehicleType.maxSeats,
            description: stv.vehicleType.description,
            estimatedTime,
            fare,
            // Service type configuration flags for UI field visibility
            serviceTypeConfig: {
              isRideType: serviceType.isRideType,
              isHour: serviceType.isHour,
              isDay: serviceType.isDay,
              oneWayMultiplier: Number(serviceType.oneWayMultiplier) || 1.0,
              twoWayMultiplier: Number(serviceType.twoWayMultiplier) || 1.8,
              dayStartTime: serviceType.dayStartTime,
              nightStartTime: serviceType.nightStartTime,
              perHourNightPrice: Number(serviceType.perHourNightPrice) || 0,
              baseFare: Number(serviceType.baseFare) || 0
            }
          });
        }
      }
    }

    const response = { data };
    await this.cacheService.set(cacheKey, response, 300);
    return response;
  }

  private async clearServiceTypeCache(serviceTypeId?: string): Promise<void> {
    const patterns: string[] = ['serviceType:*'];

    if (serviceTypeId) {
      patterns.push(`serviceType:${serviceTypeId}`);
    }

    for (const pattern of patterns) {
      const keys: string[] = await this.cacheService.getKeys(pattern);
      for (const key of keys) {
        await this.cacheService.del(key);
      }
    }
  }
}

