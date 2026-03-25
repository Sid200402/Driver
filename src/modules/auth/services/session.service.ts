/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import { Account } from '../../account/entities/account.entity';
import { Session } from '../entities/session.entity';
import { ISessionService, TokenPair } from '../interfaces/auth.interface';

@Injectable()
export class SessionService implements ISessionService {
  constructor(
    @InjectRepository(Session)
    private readonly sessionRepository: Repository<Session>,
  ) {}

  async createSession(
    account: Account, 
    tokens: TokenPair, 
    deviceInfo?: string, 
    ipAddress?: string
  ): Promise<void> {
    const session = this.sessionRepository.create({
      token: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      accountId: account.id,
      deviceInfo,
      ipAddress,
      expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      refreshExpiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000),
      lastAccessedAt: new Date(),
    });

    await this.sessionRepository.save(session);
  }

  async validateSession(token: string): Promise<Account | null> {
    const session = await this.sessionRepository.findOne({
      where: { token, isActive: true },
      relations: ['account'],
    });

    if (!session || session.expiresAt < new Date()) {
      return null;
    }

    // Check if account is suspended or deleted
    if (session.account.status === 'SUSPENDED' || session.account.status === 'DELETED') {
      // Invalidate the session
      await this.sessionRepository.update(
        { id: session.id },
        { isActive: false }
      );
      return null;
    }

    // Update last accessed time
    await this.sessionRepository.update(
      { id: session.id },
      { lastAccessedAt: new Date() }
    );

    return session.account;
  }

  async invalidateSession(token: string): Promise<void> {
    await this.sessionRepository.update({ token }, { isActive: false });
  }

  async invalidateAllSessions(accountId: string): Promise<void> {
    await this.sessionRepository.update(
      { accountId, isActive: true },
      { isActive: false }
    );
  }

  async getActiveSessions(accountId: string): Promise<Session[]> {
    return this.sessionRepository.find({
      where: { accountId, isActive: true },
      select: ['id', 'deviceInfo', 'ipAddress', 'lastAccessedAt', 'createdAt'],
      order: { lastAccessedAt: 'DESC' },
    });
  }

  async refreshSession(refreshToken: string): Promise<Account> {
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token is required');
    }

    const session = await this.sessionRepository.findOne({
      where: { refreshToken, isActive: true },
      relations: ['account'],
    });

    if (!session) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    if (session.refreshExpiresAt < new Date()) {
      await this.invalidateAllSessions(session.accountId);
      throw new UnauthorizedException('Refresh token has expired');
    }

    if (session.account.status === 'SUSPENDED' || session.account.status === 'DELETED') {
      await this.invalidateAllSessions(session.accountId);
      throw new UnauthorizedException('Account is not active');
    }

    return session.account;
  }

  async cleanupExpiredSessions(): Promise<void> {
    await this.sessionRepository.delete({
      expiresAt: LessThan(new Date()),
    });
  }
}


