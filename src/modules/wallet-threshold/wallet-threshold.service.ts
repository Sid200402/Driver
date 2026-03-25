/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable, HttpStatus } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MESSAGE_CODES } from '../../shared/constants/message-codes';
import { MessageType } from '../../shared/enums/message-type.enum';
import { DefaultStatus } from '../../shared/enums/status.enum';
import { CustomException } from '../../shared/exceptions/custom.exception';
import { CreateWalletThresholdDto } from './dto/create-wallet-threshold.dto';
import { QueryWalletThresholdDto } from './dto/query-wallet-threshold.dto';
import { UpdateWalletThresholdDto } from './dto/update-wallet-threshold.dto';
import { WalletThreshold } from './entities/wallet-threshold.entity';
import { IWalletThresholdService } from './interfaces/wallet-threshold-service.interface';

@Injectable()
export class WalletThresholdService implements IWalletThresholdService {
  constructor(
    @InjectRepository(WalletThreshold)
    private readonly thresholdRepository: Repository<WalletThreshold>,
  ) {}

  async create(createDto: CreateWalletThresholdDto): Promise<WalletThreshold> {
    const threshold = this.thresholdRepository.create(createDto);
    return await this.thresholdRepository.save(threshold);
  }

  async findAll(query: QueryWalletThresholdDto): Promise<[WalletThreshold[], number]> {
    const { limit = 10, offset = 0, serviceTypeId, status } = query;
    const queryBuilder = this.thresholdRepository
      .createQueryBuilder('threshold')
      .leftJoinAndSelect('threshold.serviceType', 'serviceType');

    if (serviceTypeId) {
      queryBuilder.andWhere('threshold.serviceTypeId = :serviceTypeId', { serviceTypeId });
    }

    if (status) {
      queryBuilder.andWhere('threshold.status = :status', { status });
    }

    return await queryBuilder
      .orderBy('threshold.createdAt', 'DESC')
      .skip(offset)
      .take(limit)
      .getManyAndCount();
  }

  async findOne(id: string): Promise<WalletThreshold> {
    const threshold = await this.thresholdRepository.findOne({
      where: { id },
      relations: ['serviceType'],
    });
    if (!threshold) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }
    return threshold;
  }

  async findByServiceType(serviceTypeId: string): Promise<WalletThreshold | null> {
    return await this.thresholdRepository.findOne({
      where: { serviceTypeId, status: DefaultStatus.ACTIVE },
    });
  }

  async update(id: string, updateDto: UpdateWalletThresholdDto): Promise<WalletThreshold> {
    await this.findOne(id);
    await this.thresholdRepository.update(id, updateDto);
    return this.findOne(id);
  }

  async updateStatus(id: string, status: DefaultStatus): Promise<WalletThreshold> {
    await this.findOne(id);
    await this.thresholdRepository.update(id, { status });
    return this.findOne(id);
  }

  async remove(id: string): Promise<void> {
    await this.findOne(id);
    await this.thresholdRepository.softDelete(id);
  }
}
