/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { PartialType } from '@nestjs/swagger';
import { CreateBankDetailDto } from './create-bank-detail.dto';
import { AccountStatus } from '../../../shared/enums/bank.enum';

export class UpdateBankDetailDto extends PartialType(CreateBankDetailDto) {
    status: AccountStatus;
}


