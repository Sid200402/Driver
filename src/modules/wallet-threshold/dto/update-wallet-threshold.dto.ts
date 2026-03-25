/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { PartialType } from '@nestjs/mapped-types';
import { CreateWalletThresholdDto } from './create-wallet-threshold.dto';

export class UpdateWalletThresholdDto extends PartialType(CreateWalletThresholdDto) {}
