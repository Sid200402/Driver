/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaginatedResult } from '../../core/interfaces/paginated-result.interface';
import { CacheService } from '../../core/services/cache.service';
import {
  QueryBuilderService,
  QueryConfig,
} from '../../core/services/query-builder.service';
import { MESSAGE_CODES } from '../../shared/constants/message-codes';
import { MessageType } from '../../shared/enums/message-type.enum';
import { DefaultStatus } from '../../shared/enums/status.enum';
import { CustomException } from '../../shared/exceptions/custom.exception';
import type { CreateSettingDto } from './dto/create-setting.dto';
import type { QuerySettingDto } from './dto/query-setting.dto';
import type { UpdateSettingDto } from './dto/update-setting.dto';
import type { UpdateSystemSettingDto } from './dto/update-system-setting.dto';
import { Setting } from './entities/setting.entity';
import type { ISettingsService } from './interfaces/settings-service.interface';

@Injectable()
export class SettingsService implements ISettingsService {
  private readonly queryConfig: QueryConfig<Setting> = {
    alias: 'setting',
    searchFields: [
      'title',
      'message',
      'userDomain',
      'adminDomain',
      'mobileDomain',
    ],
    sortableFields: ['title', 'createdAt', 'updatedAt', 'status'],
    defaultSortField: 'createdAt',
    customFilters: (qb, query: QuerySettingDto) => {
      if (query.status?.length) {
        qb.andWhere('setting.status IN (:...status)', { status: query.status });
      }
    },
  };

  constructor(
    @InjectRepository(Setting)
    private readonly settingRepository: Repository<Setting>,
    private readonly cacheService: CacheService,
    private readonly queryBuilderService: QueryBuilderService,
  ) { }

  async create(createSettingDto: CreateSettingDto): Promise<Setting> {
    const setting = this.settingRepository.create(createSettingDto);
    const savedSetting = await this.settingRepository.save(setting);
    await this.clearCache();
    return savedSetting;
  }

  async findAll(query: QuerySettingDto): Promise<PaginatedResult<Setting>> {
    const cacheKey = `settings:all:${JSON.stringify(query)}`;
    const cached =
      await this.cacheService.get<PaginatedResult<Setting>>(cacheKey);
    if (cached) {
      return cached;
    }

    const { limit = 10, offset = 0 } = query;
    const queryBuilder = this.settingRepository
      .createQueryBuilder('setting')
      .select([
        'setting.id',
        'setting.title',
        'setting.message',
        'setting.userSetting',
        'setting.adminSetting',
        'setting.mobileSetting',
        'setting.userDomain',
        'setting.adminDomain',
        'setting.mobileDomain',
        'setting.userMaintenanceMode',
        'setting.adminMaintenanceMode',
        'setting.mobileMaintenanceMode',
        'setting.userLoginLogo',
        'setting.adminLoginLogo',
        'setting.mobileLoginLogo',
        'setting.userRegisterLogo',
        'setting.adminRegisterLogo',
        'setting.mobileRegisterLogo',
        'setting.userLoginBackground',
        'setting.adminLoginBackground',
        'setting.mobileLoginBackground',
        'setting.userRegisterBackground',
        'setting.adminRegisterBackground',
        'setting.mobileRegisterBackground',
        'setting.accountLevel',
        'setting.multiDeviceLogin',
        'setting.partnerCommissionType',
        'setting.siteTitle',
        'setting.siteTagline',
        'setting.siteDescription',
        'setting.logoLight',
        'setting.logoDark',
        'setting.favicon',
        'setting.defaultLanguage',
        'setting.supportEmail',
        'setting.supportPhone',
        'setting.companyName',
        'setting.companyWebsite',
        'setting.companyAddress',
        'setting.facebookUrl',
        'setting.twitterUrl',
        'setting.instagramUrl',
        'setting.linkedinUrl',
        'setting.status',
        'setting.createdAt',
        'setting.updatedAt',
        'setting.createdBy',
        'setting.updatedBy'
      ]);

    if (query.status?.length) {
      queryBuilder.andWhere('setting.status IN (:...status)', { status: query.status });
    }

    if (query.search) {
      queryBuilder.andWhere(
        '(setting.title LIKE :search OR setting.message LIKE :search OR setting.userDomain LIKE :search OR setting.adminDomain LIKE :search OR setting.mobileDomain LIKE :search)',
        { search: `%${query.search}%` }
      );
    }

    const [data, total] = await queryBuilder
      .orderBy('setting.createdAt', 'DESC')
      .take(limit)
      .skip(offset)
      .getManyAndCount();

    const result = { data, total };
    await this.cacheService.set(cacheKey, result, 300);
    return result;
  }

  async findOne(id: string): Promise<Setting> {
    const cacheKey = `setting:${id}`;
    const cached = await this.cacheService.get<Setting>(cacheKey);
    if (cached) return cached;

    const setting = await this.settingRepository.findOne({
      where: { id, status: DefaultStatus.ACTIVE },
    });

    if (!setting) {
      throw new CustomException(
        MESSAGE_CODES.SETTING_NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    await this.cacheService.set(cacheKey, setting, 300);
    return setting;
  }

  async findOneByDomain(domain: string): Promise<Setting> {
    const cacheKey = `setting:domain:${domain}`;
    const cached = await this.cacheService.get<Setting>(cacheKey);
    if (cached) return cached;

    const setting = await this.settingRepository
      .createQueryBuilder('setting')
      .where(
        '(setting.userDomain = :domain OR setting.adminDomain = :domain OR ' +
        'setting.mobileDomain = :domain)',
        { domain },
      )
      .andWhere('setting.status = :status', { status: DefaultStatus.ACTIVE })
      .leftJoinAndSelect('setting.sliders', 'sliders')
      .leftJoinAndSelect('setting.accountLevel', 'accountLevel')
      .leftJoinAndSelect('setting.pages', 'pages')
      .getOne();

    if (!setting) {
      throw new CustomException(
        MESSAGE_CODES.SETTING_DOMAIN_NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    await this.cacheService.set(cacheKey, setting, 300);
    return setting;
  }

  async update(
    id: string,
    updateSettingDto: UpdateSettingDto,
  ): Promise<Setting> {
    const existingSetting = await this.settingRepository.findOne({
      where: { id },
    });
    if (!existingSetting) {
      throw new CustomException(
        MESSAGE_CODES.SETTING_NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    Object.assign(existingSetting, updateSettingDto);
    const updatedSetting = await this.settingRepository.save(existingSetting);
    await this.clearCache();
    return updatedSetting;
  }

  async status(
    id: string,
    status: DefaultStatus,
    updatedBy: string,
  ): Promise<Setting> {
    const setting = await this.settingRepository.findOne({ where: { id } });

    if (!setting) {
      throw new CustomException(
        MESSAGE_CODES.SETTING_NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    setting.status = status;
    setting.updatedBy = updatedBy;

    const updatedSetting = await this.settingRepository.save(setting);
    await this.clearCache();
    return updatedSetting;
  }

  async getSystemSettings(): Promise<Setting> {
    const cacheKey = 'system:settings';
    const cached = await this.cacheService.get<Setting>(cacheKey);
    if (cached) return cached;

    const queryBuilder = this.settingRepository
      .createQueryBuilder('setting')
      .select([
        'setting.id',
        'setting.title',
        'setting.message',
        'setting.userSetting',
        'setting.adminSetting',
        'setting.mobileSetting',
        'setting.userDomain',
        'setting.adminDomain',
        'setting.mobileDomain',
        'setting.userMaintenanceMode',
        'setting.adminMaintenanceMode',
        'setting.mobileMaintenanceMode',
        'setting.userLoginLogo',
        'setting.adminLoginLogo',
        'setting.mobileLoginLogo',
        'setting.userRegisterLogo',
        'setting.adminRegisterLogo',
        'setting.mobileRegisterLogo',
        'setting.userLoginBackground',
        'setting.adminLoginBackground',
        'setting.mobileLoginBackground',
        'setting.userRegisterBackground',
        'setting.adminRegisterBackground',
        'setting.mobileRegisterBackground',
        'setting.accountLevel',
        'setting.multiDeviceLogin',
        'setting.partnerCommissionType',
        'setting.siteTitle',
        'setting.siteTagline',
        'setting.siteDescription',
        'setting.logoLight',
        'setting.logoDark',
        'setting.favicon',
        'setting.defaultLanguage',
        'setting.supportEmail',
        'setting.supportPhone',
        'setting.companyName',
        'setting.companyWebsite',
        'setting.companyAddress',
        'setting.facebookUrl',
        'setting.twitterUrl',
        'setting.instagramUrl',
        'setting.linkedinUrl',
        'setting.status',
        'setting.createdAt',
        'setting.updatedAt',
        'setting.createdBy',
        'setting.updatedBy'
      ])
      .where('setting.status = :status', { status: DefaultStatus.ACTIVE })
      .orderBy('setting.createdAt', 'ASC');

    const setting = await queryBuilder.getOne();

    if (!setting) {
      throw new CustomException(
        MESSAGE_CODES.SETTING_NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    await this.cacheService.set(cacheKey, setting, 300);
    return setting;
  }

  async updateSystemSettings(updateSystemSettingDto: UpdateSystemSettingDto): Promise<Setting> {
    let setting = await this.settingRepository.findOne({
      where: { status: DefaultStatus.ACTIVE },
      order: { createdAt: 'ASC' },
    });

    if (!setting) {
      setting = await this.getSystemSettings();
    }

    Object.assign(setting, updateSystemSettingDto);
    const updatedSetting = await this.settingRepository.save(setting);
    await this.clearCache();
    return updatedSetting;
  }

  private async clearCache(): Promise<void> {
    const keys = await this.cacheService.getKeys('setting*');
    await Promise.all(keys.map(key => this.cacheService.del(key)));
  }
}


