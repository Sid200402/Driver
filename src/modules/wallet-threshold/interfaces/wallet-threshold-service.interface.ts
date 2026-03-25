/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { DefaultStatus } from '../../../shared/enums/status.enum';
import { CreateWalletThresholdDto } from '../dto/create-wallet-threshold.dto';
import { QueryWalletThresholdDto } from '../dto/query-wallet-threshold.dto';
import { UpdateWalletThresholdDto } from '../dto/update-wallet-threshold.dto';
import { WalletThreshold } from '../entities/wallet-threshold.entity';

export interface IWalletThresholdService {
  create(createDto: CreateWalletThresholdDto): Promise<WalletThreshold>;
  findAll(query: QueryWalletThresholdDto): Promise<[WalletThreshold[], number]>;
  findOne(id: string): Promise<WalletThreshold>;
  findByServiceType(serviceTypeId: string): Promise<WalletThreshold | null>;
  update(id: string, updateDto: UpdateWalletThresholdDto): Promise<WalletThreshold>;
  updateStatus(id: string, status: DefaultStatus): Promise<WalletThreshold>;
  remove(id: string): Promise<void>;
}
