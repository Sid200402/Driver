/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Account } from '../../modules/account/entities/account.entity';
import { UserRoles } from '../enums/accouts.enum';

@Injectable()
export class UserIdGeneratorService {
  constructor(
    @InjectRepository(Account)
    private readonly accountRepository: Repository<Account>,
  ) {}

  async generateUserId(role: UserRoles): Promise<string> {
    const prefix = this.getRolePrefix(role);
    let attempts = 0;
    const maxAttempts = 100;

    while (attempts < maxAttempts) {
      const now = new Date();
      const year = now.getFullYear().toString(); // 2026
      const date = now.getDate().toString().padStart(2, '0'); // 01-31
      const month = (now.getMonth() + 1).toString().padStart(2, '0'); // 01-12
      
      // Generate random number with better error handling
      let random: number;
      try {
        random = Math.floor(Math.random() * 9999);
        // Ensure random is a valid number
        if (isNaN(random) || random < 0) {
          random = Math.floor(Date.now() % 9999);
        }
      } catch (error) {
        // Fallback to timestamp-based random
        random = Math.floor(Date.now() % 9999);
      }
      
      const randomStr = random.toString().padStart(4, '0'); // 0000-9999
      const newUserId = `${prefix}${year}${date}${month}${randomStr}`;

      // Validate the generated userId
      if (newUserId.includes('NaN') || newUserId.includes('undefined')) {
        console.error('Invalid userId generated:', { prefix, year, date, month, random, newUserId });
        attempts++;
        continue;
      }

      const exists = await this.accountRepository.findOne({
        where: { userId: newUserId }
      });

      if (!exists) {
        console.log('Generated userId:', newUserId);
        return newUserId;
      }

      attempts++;
      // Small delay to ensure different random number
      await new Promise(resolve => setTimeout(resolve, 1));
    }

    throw new Error('Failed to generate unique userId after multiple attempts');
  }

  private getRolePrefix(role: UserRoles): string {
    switch (role) {
      case UserRoles.USER:
        return 'US';
      case UserRoles.DRIVER:
        return 'DRIV';
      case UserRoles.ADMIN:
        return 'AD';
      case UserRoles.STAFF:
        return 'ST';
      case UserRoles.SUBADMIN:
        return 'SUB';
      default:
        return 'US';
    }
  }
}

