/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ITokenService, TokenPayload } from '../interfaces/auth.interface';

@Injectable()
export class TokenService implements ITokenService {
  constructor(private readonly jwtService: JwtService) {}

  generateAccessToken(payload: TokenPayload): string {
    return this.jwtService.sign(payload, { expiresIn: '365d' });
  }

  generateRefreshToken(payload: TokenPayload): string {
    return this.jwtService.sign(payload, { expiresIn: '365d' });
  }

  generateResetToken(payload: any): string {
    return this.jwtService.sign(payload, { expiresIn: '15m' });
  }

  verifyToken(token: string): TokenPayload {
    return this.jwtService.verify(token);
  }

  verifyResetToken(token: string): any {
    return this.jwtService.verify(token);
  }

  generateTokenPair(account: any): { accessToken: string; refreshToken: string } {
    const payload = {
      sub: account.id,
      loginId: account.loginId,
      roles: account.roles || []
    };
    
    return {
      accessToken: this.generateAccessToken(payload),
      refreshToken: this.generateRefreshToken(payload)
    };
  }
}


