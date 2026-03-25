/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable, NotFoundException, BadRequestException, InternalServerErrorException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, MoreThanOrEqual, Brackets, Not } from 'typeorm';
import { Zone } from '../entities/zone.entity';
import { Driver } from '../../drivers/entities/driver.entity';
import { DriverActiveStatus } from '../../../shared/enums/driver-active-status.enum';
import { DefaultStatus } from '../../../shared/enums/status.enum';
import { CreateZoneDto } from '../dto/create-zone.dto';
import { UpdateZoneDto } from '../dto/update-zone.dto';
import { QueryZoneDto } from '../dto/query-zone.dto';
import { SortOrder } from '../../../shared/enums/sort.enum';
import { IZoneService } from '../interfaces/zone-service.interface';
import { CacheService } from '../../../core/services/cache.service';
import { MapsService } from '../../maps/maps.service';

@Injectable()
export class ZoneService implements IZoneService {
  private readonly CACHE_TTL = 300;

  constructor(
    @InjectRepository(Zone)
    private zoneRepository: Repository<Zone>,
    @InjectRepository(Driver)
    private driverRepository: Repository<Driver>,
    private readonly cacheService: CacheService,
    private readonly mapsService: MapsService,
  ) { }

  private async invalidateCache(): Promise<void> {
    const patterns = ['zone:*', 'zones:*'];
    await Promise.all(patterns.map(pattern => 
      this.cacheService.getKeys(pattern).then(keys => 
        Promise.all(keys.map(key => this.cacheService.del(key)))
      )
    ));
  }

  async getStats() {
    try {
      const cacheKey = 'zones:stats';
      let stats = await this.cacheService.get<any>(cacheKey);

      if (!stats) {
        const now = new Date();
        const thisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const thisWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

        const totalZones = await this.zoneRepository.count({ where: { status: Not(DefaultStatus.DELETED) } });
        const zonesThisMonth = await this.zoneRepository.count({ where: { createdAt: MoreThanOrEqual(thisMonth) } });
        const activeZones = await this.zoneRepository.count({ where: { status: DefaultStatus.ACTIVE } });
        const deactiveZones = await this.zoneRepository.count({ where: { status: DefaultStatus.DEACTIVE } });
        const pendingZones = await this.zoneRepository.count({ where: { status: DefaultStatus.PENDING } });
        const deletedZones = await this.zoneRepository.count({ where: { status: DefaultStatus.DELETED } });
        const activeZonesThisWeek = await this.zoneRepository.count({
          where: { status: DefaultStatus.ACTIVE, createdAt: MoreThanOrEqual(thisWeek) }
        });

        const totalDrivers = await this.driverRepository.count();
        const onlineDrivers = await this.driverRepository.count({
          where: { activeStatus: DriverActiveStatus.ONLINE }
        });

        stats = {
          totalZones,
          zonesThisMonth,
          activeZones,
          activeZonesThisWeek,
          totalDrivers,
          onlineDrivers,
          avgWaitTime: 0,
          waitTimeImprovement: -1,
          statusCounts: {
            all: totalZones,
            active: activeZones,
            deactive: deactiveZones,
            pending: pendingZones,
            deleted: deletedZones,
          },
        };

        await this.cacheService.set(cacheKey, stats, this.CACHE_TTL);
      }

      return stats;
    } catch (error) {
      throw new InternalServerErrorException('Failed to fetch zone statistics');
    }
  }

  async create(createDto: CreateZoneDto, userId: string): Promise<Zone> {
    try {
      if (createDto.code) {
        const existing = await this.findByCode(createDto.code);
        if (existing) {
          throw new BadRequestException(`Zone with code '${createDto.code}' already exists`);
        }
      }

      const hasCircular = createDto.latitude && createDto.longitude && createDto.radius;
      const hasPolygonal = createDto.boundaries;

      if (!hasCircular && !hasPolygonal) {
        throw new BadRequestException('Either provide (latitude, longitude, radius) for circular zone OR boundaries for polygonal zone');
      }

      if (hasCircular && hasPolygonal) {
        throw new BadRequestException('Provide either circular zone (lat/lng/radius) OR polygonal zone (boundaries), not both');
      }

      const zone = this.zoneRepository.create({ ...createDto, createdBy: userId, updatedBy: userId });
      const result = await this.zoneRepository.save(zone);
      await this.invalidateCache();
      return result;
    } catch (error) {
      if (error instanceof BadRequestException) throw error;
      console.error('Zone creation error:', error);
      throw new InternalServerErrorException(error.message || 'Failed to create zone');
    }
  }

  async findAll(query?: QueryZoneDto): Promise<[Zone[], number]> {
    try {
      if (!query) {
        const cacheKey = 'zones:active';
        let result = await this.cacheService.get<[Zone[], number]>(cacheKey);

        if (!result) {
          const zones = await this.zoneRepository.find({
            where: { status: DefaultStatus.ACTIVE },
            order: { priority: 'ASC' },
          });
          result = [zones, zones.length];
          await this.cacheService.set(cacheKey, result, this.CACHE_TTL);
        }
        return result;
      }

      const cacheKey = `zones:list:${JSON.stringify(query)}`;
      let result = await this.cacheService.get<[Zone[], number]>(cacheKey);

      if (!result) {
        const { limit = 10, offset = 0 } = query;
        const queryBuilder = this.zoneRepository
          .createQueryBuilder('zone')
          .leftJoinAndSelect('zone.city', 'city')
          .select([
            'zone.id',
            'zone.name',
            'zone.code',
            'zone.latitude',
            'zone.longitude',
            'zone.radius',
            'zone.boundaries',
            'zone.status',
            'zone.priority',
            'zone.basePrice',
            'zone.createdAt',
            'zone.updatedAt',
            'city.id',
            'city.name'
          ]);

        if (query.search) {
          queryBuilder.andWhere(
            new Brackets((qb) => {
              qb.where('zone.name LIKE :search', { search: `%${query.search}%` })
                .orWhere('zone.code LIKE :search', { search: `%${query.search}%` })
                .orWhere('city.name LIKE :search', { search: `%${query.search}%` });
            })
          );
        }
        if (query.cityId && query.cityId.length > 0) {
          queryBuilder.andWhere('zone.cityId = :cityId', { cityId: query.cityId });
        }

        if (query.status && query.status.length > 0) {
          queryBuilder.andWhere('zone.status = :status', { status: query.status });
        } else {
          // If no status provided, exclude deleted records by default
          queryBuilder.andWhere('zone.status != :deletedStatus', { deletedStatus: DefaultStatus.DELETED });
        }

        if (query.fromDate) {
          queryBuilder.andWhere('zone.createdAt >= :fromDate', { fromDate: new Date(query.fromDate) });
        }

        if (query.toDate) {
          queryBuilder.andWhere('zone.createdAt <= :toDate', { toDate: new Date(query.toDate) });
        }

        if (query.sortKey && query.sortValue && (query.sortValue === SortOrder.ASC || query.sortValue === SortOrder.DESC)) {
          queryBuilder.orderBy(`zone.${query.sortKey}`, query.sortValue);
        } else {
          queryBuilder.orderBy('zone.createdAt', 'DESC');
        }

        result = await queryBuilder
          .take(limit)
          .skip(offset)
          .getManyAndCount();

        await this.cacheService.set(cacheKey, result, this.CACHE_TTL);
      }

      return result;
    } catch (error) {
      throw new InternalServerErrorException('Failed to fetch zones');
    }
  }

  async findById(id: string): Promise<Zone> {
    try {
      const cacheKey = `zone:${id}`;
      let zone = await this.cacheService.get<Zone>(cacheKey);

      if (!zone) {
        zone = await this.zoneRepository.findOne({ where: { id } });
        if (!zone) {
          throw new NotFoundException(`Zone with ID ${id} not found`);
        }
        await this.cacheService.set(cacheKey, zone, this.CACHE_TTL);
      }

      return zone;
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException('Failed to fetch zone');
    }
  }

  async update(id: string, updateDto: UpdateZoneDto, userId: string): Promise<Zone> {
    try {
      await this.findById(id);

      if (updateDto.code) {
        const existing = await this.findByCode(updateDto.code);
        if (existing && existing.id !== id) {
          throw new BadRequestException(`Zone with code '${updateDto.code}' already exists`);
        }
      }

      await this.zoneRepository.update(id, { ...updateDto, updatedBy: userId });
      await this.invalidateCache();
      return this.findById(id);
    } catch (error) {
      if (error instanceof NotFoundException || error instanceof BadRequestException) throw error;
      throw new InternalServerErrorException('Failed to update zone');
    }
  }

  async updateStatus(id: string, status: DefaultStatus, userId: string): Promise<Zone> {
    try {
      await this.findById(id);
      await this.zoneRepository.update(id, { status, updatedBy: userId });
      await this.invalidateCache();
      return this.findById(id);
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException('Failed to update zone status');
    }
  }

  async delete(id: string, hard: boolean = false): Promise<void> {
    try {
      const zone = await this.zoneRepository.findOne({ 
        where: { 
          id,
          status: Not(DefaultStatus.DELETED) // Only find non-deleted zones
        } 
      });
      
      if (!zone) {
        throw new NotFoundException(`Zone with ID ${id} not found`);
      }

      if (hard) {
        // Hard delete - permanently remove
        await this.zoneRepository.remove(zone);
      } else {
        // Soft delete - mark as deleted
        zone.status = DefaultStatus.DELETED;
        zone.updatedAt = new Date();
        await this.zoneRepository.save(zone);
      }
      
      await this.invalidateCache();
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      console.error('Zone deletion error:', error);
      throw new InternalServerErrorException('Failed to delete zone');
    }
  }

  async findByCode(code: string): Promise<Zone | null> {
    return this.zoneRepository.findOne({ where: { code } });
  }

  async findZoneByCoordinates(lat: number, lng: number): Promise<Zone | null> {
    const zones = await this.zoneRepository.find({
      where: { status: DefaultStatus.ACTIVE },
      order: { priority: 'ASC' },
    });

    for (const zone of zones) {
      if (zone.boundaries) {
        const polygon = this.parseBoundaries(zone.boundaries);
        if (this.mapsService.isPointInPolygon({ lat, lng }, polygon)) {
          return zone;
        }
      } else if (zone.latitude && zone.longitude && zone.radius) {
        if (this.mapsService.isPointInCircle(
          { lat, lng },
          { lat: zone.latitude, lng: zone.longitude },
          zone.radius
        )) {
          return zone;
        }
      }
    }

    return null;
  }

  private parseBoundaries(boundaries: string): Array<{ lat: number; lng: number }> {
    try {
      const parsed = JSON.parse(boundaries);
      if (Array.isArray(parsed)) {
        return parsed.map(coord => ({
          lat: parseFloat(coord.lat || coord.latitude),
          lng: parseFloat(coord.lng || coord.longitude),
        }));
      }
      return [];
    } catch {
      return [];
    }
  }

  async getZonePricing(zoneId: string): Promise<{ basePricePerKm: number; minimumFare: number }> {
    try {
      const zone = await this.findById(zoneId);
      return {
        basePricePerKm: 0,
        minimumFare: 0,
      };
    } catch (error) {
      if (error instanceof NotFoundException) throw error;
      throw new InternalServerErrorException('Failed to fetch zone pricing');
    }
  }


}

