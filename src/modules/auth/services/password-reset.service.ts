/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CacheService } from '../../../core/services/cache.service';
import { MESSAGE_CODES } from '../../../shared/constants/message-codes';
import { MessageType } from '../../../shared/enums/message-type.enum';
import { CustomException } from '../../../shared/exceptions/custom.exception';
import { Account } from '../../account/entities/account.entity';
import type { IEmailService } from '../../email/interfaces/email-service.interface';
import type { IPasswordService, ITokenService } from '../interfaces/auth.interface';

@Injectable()
export class PasswordResetService {
  constructor(
    @InjectRepository(Account)
    private readonly accountRepository: Repository<Account>,
    @Inject('IPasswordService')
    private readonly passwordService: IPasswordService,
    @Inject('ITokenService')
    private readonly tokenService: ITokenService,
    @Inject('IEmailService')
    private readonly emailService: IEmailService,
    private readonly cacheService: CacheService,
  ) {}

  async forgotPassword(email: string): Promise<{ otp: string }> {
    const account = await this.accountRepository.findOne({
      where: [{ email }, { loginId: email }],
      select: ['id', 'email', 'loginId'],
    });

    if (!account) {
      throw new CustomException(
        MESSAGE_CODES.AUTH_EMAIL_NOT_FOUND,
        MessageType.ERROR,
      );
    }
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    await this.cacheService.set(
      `password_reset_otp:${email}`,
      otp,
      600,
    );

    this.emailService.sendPasswordResetOTP(email, otp).catch(() => {});

    return { otp };
  }

  async verifyResetOTP(email: string, otp: string): Promise<{ verificationToken: string }> {
    const cachedOTP = await this.cacheService.get(`password_reset_otp:${email}`);
    
    if (!cachedOTP || cachedOTP !== otp) {
      throw new CustomException(
        MESSAGE_CODES.AUTH_OTP_INVALID,
        MessageType.ERROR,
      );
    }
    const verificationToken = `reset_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    await this.cacheService.set(
      `password_reset_verified:${verificationToken}`,
      email,
      300,
    );
    await this.cacheService.del(`password_reset_otp:${email}`);

    return { verificationToken };
  }

  async resetPassword(verificationToken: string, newPassword: string, confirmPassword: string): Promise<void> {
    // Verify passwords match
    if (newPassword !== confirmPassword) {
      throw new CustomException(
        MESSAGE_CODES.AUTH_PASSWORD_MISMATCH,
        MessageType.ERROR,
      );
    }

    // Get email from verification token
    const email = await this.cacheService.get(`password_reset_verified:${verificationToken}`);
    
    if (!email) {
      throw new CustomException(
        MESSAGE_CODES.AUTH_TOKEN_INVALID,
        MessageType.ERROR,
      );
    }

    const account = await this.accountRepository.findOne({
      where: { email: email as string },
    });

    if (!account) {
      throw new CustomException(
        MESSAGE_CODES.AUTH_ACCOUNT_NOT_FOUND,
        MessageType.ERROR,
      );
    }

    const hashedPassword = await this.passwordService.hash(newPassword);
    await this.accountRepository.update(account.id, {
      password: hashedPassword,
      updatedBy: account.id,
    });

    // Remove verification token from cache
    await this.cacheService.del(`password_reset_verified:${verificationToken}`);
  }
}

