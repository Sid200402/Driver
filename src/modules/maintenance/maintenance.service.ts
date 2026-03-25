/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaginatedResult } from '../../core/interfaces/paginated-result.interface';
import { QueryBuilderService } from '../../core/services/query-builder.service';
import { CreateMaintenanceHistoryDto, UpdateMaintenanceHistoryDto } from './dto/maintenance-history.dto';
import { CreateMaintenanceDto, UpdateMaintenanceConfigDto } from './dto/maintenance-config.dto';
import { QueryMaintenanceDto } from './dto/query-maintenance.dto';
import { MaintenanceConfig } from './entities/maintenance.entity';
import { MaintenanceHistory } from './entities/maintenanceHistory.entity';
import { IMaintenanceService } from './interfaces/maintenance-service.interface';

@Injectable()
export class MaintenanceService implements IMaintenanceService {
  constructor(
    @InjectRepository(MaintenanceConfig)
    private readonly maintenanceConfigRepository: Repository<MaintenanceConfig>,
    @InjectRepository(MaintenanceHistory)
    private readonly maintenanceHistoryRepository: Repository<MaintenanceHistory>,
    private readonly queryBuilderService: QueryBuilderService,
  ) {}

  async getMaintenanceConfig(): Promise<MaintenanceConfig> {
    let config = await this.maintenanceConfigRepository.findOne({ where: {} });
    if (!config) {
      config = this.maintenanceConfigRepository.create({ isEnabled: false });
      await this.maintenanceConfigRepository.save(config);
    }
    return config;
  }

  async updateMaintenanceConfig(updateDto: UpdateMaintenanceConfigDto, updatedBy: string): Promise<MaintenanceConfig> {
    const config = await this.getMaintenanceConfig();
    Object.assign(config, updateDto, { updatedBy });
    return this.maintenanceConfigRepository.save(config);
  }

  async enableMaintenance(createDto: CreateMaintenanceDto, createdBy: string): Promise<{ config: MaintenanceConfig; history: MaintenanceHistory }> {
    const config = await this.getMaintenanceConfig();
    const now = new Date();
    
    // Update config
    Object.assign(config, {
      isEnabled: true,
      currentMessage: createDto.message,
      allowAdminAccess: createDto.allowAdminAccess ?? true,
      whitelistedIps: createDto.whitelistedIps ?? [],
      scheduledStartTime: new Date(createDto.startTime),
      scheduledEndTime: new Date(createDto.endTime),
      updatedBy: createdBy
    });
    
    const savedConfig = await this.maintenanceConfigRepository.save(config);
    
    // Create history record
    const history = this.maintenanceHistoryRepository.create({
      message: createDto.message,
      startTime: new Date(createDto.startTime),
      endTime: new Date(createDto.endTime),
      reason: createDto.reason,
      estimatedDurationMinutes: createDto.estimatedDurationMinutes,
      allowAdminAccess: createDto.allowAdminAccess ?? true,
      whitelistedIps: createDto.whitelistedIps ?? [],
      actualStartTime: now,
      isCompleted: false,
      createdBy
    });
    
    const savedHistory = await this.maintenanceHistoryRepository.save(history);
    
    return { config: savedConfig, history: savedHistory };
  }

  async disableMaintenance(updatedBy: string): Promise<{ config: MaintenanceConfig; history: MaintenanceHistory }> {
    const config = await this.getMaintenanceConfig();
    const now = new Date();
    
    // Find the current active maintenance history
    const activeHistory = await this.maintenanceHistoryRepository.findOne({
      where: { isCompleted: false },
      order: { createdAt: 'DESC' }
    });
    
    if (!activeHistory) {
      throw new NotFoundException('No active maintenance session found');
    }
    
    // Update config
    Object.assign(config, {
      isEnabled: false,
      currentMessage: null,
      scheduledStartTime: null,
      scheduledEndTime: null,
      updatedBy
    });
    
    const savedConfig = await this.maintenanceConfigRepository.save(config);
    
    // Update history record
    const actualDuration = Math.floor((now.getTime() - activeHistory.actualStartTime.getTime()) / (1000 * 60));
    Object.assign(activeHistory, {
      actualEndTime: now,
      actualDurationMinutes: actualDuration,
      isCompleted: true,
      updatedBy
    });
    
    const savedHistory = await this.maintenanceHistoryRepository.save(activeHistory);
    
    return { config: savedConfig, history: savedHistory };
  }

  async createMaintenanceHistory(createDto: CreateMaintenanceHistoryDto, createdBy: string): Promise<MaintenanceHistory> {
    const history = this.maintenanceHistoryRepository.create({ ...createDto, createdBy });
    return this.maintenanceHistoryRepository.save(history);
  }

  async findAllMaintenanceHistory(query: QueryMaintenanceDto): Promise<PaginatedResult<MaintenanceHistory>> {
    const { limit = 10, offset = 0, status } = query;
    const queryBuilder = this.maintenanceHistoryRepository.createQueryBuilder('maintenance_history');
    
    if (status) {
      queryBuilder.andWhere('maintenance_history.status = :status', { status });
    }
    
    queryBuilder.orderBy('maintenance_history.createdAt', 'DESC');
    
    return this.queryBuilderService.paginate(queryBuilder, offset, limit);
  }

  async findMaintenanceHistoryById(id: string): Promise<MaintenanceHistory> {
    const history = await this.maintenanceHistoryRepository.findOne({ where: { id } });
    if (!history) {
      throw new NotFoundException('Maintenance history not found');
    }
    return history;
  }

  async updateMaintenanceHistory(id: string, updateDto: UpdateMaintenanceHistoryDto, updatedBy: string): Promise<MaintenanceHistory> {
    const history = await this.findMaintenanceHistoryById(id);
    Object.assign(history, updateDto, { updatedBy });
    return this.maintenanceHistoryRepository.save(history);
  }

  async removeMaintenanceHistory(id: string): Promise<void> {
    const history = await this.findMaintenanceHistoryById(id);
    await this.maintenanceHistoryRepository.remove(history);
  }
}