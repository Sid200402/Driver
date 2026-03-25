/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import type { UserRoles } from '../../../shared/enums/accouts.enum';
import type { Account } from '../../account/entities/account.entity';
import type { SendOtpDto } from '../dto/register.dto';
import type { VerifyOTPDto } from '../dto/login.dto';
import type { CompleteRegistrationDto } from '../dto/register.dto';

export interface IAuthenticationService {
  authenticate(loginId: string, password: string, domain: string): Promise<AuthResult>;
  verifyOTPAndLogin(phoneNumber: string, otp: string, deviceId?: string, fcmToken?: string): Promise<AuthResult>;
  sendLoginOTP(phoneNumber: string, role: UserRoles): Promise<{ message: string }>;
  verifyLoginOTP(phoneNumber: string, otp: string, role: UserRoles, deviceId?: string, fcmToken?: string): Promise<AuthResult>;
  loginWithGoogle(idToken: string, deviceId?: string, fcmToken?: string): Promise<AuthResult>;
  loginWithFacebook(accessToken: string, deviceId?: string, fcmToken?: string): Promise<AuthResult>;
  adminLoginSendOtp(loginId: string, password: string): Promise<{ message: string }>;
  adminLoginVerifyOtp(loginId: string, otp: string): Promise<AuthResult>;
  userSendOtp(dto: SendOtpDto): Promise<{ message: string }>;
  userVerifyOtp(dto: VerifyOTPDto): Promise<{ message: string; tokens: TokenPair; latest: boolean }>;
  userCompleteRegistration(accountId: string, registerDto: CompleteRegistrationDto): Promise<{ message: string }>;
  driverSendOtp(dto: SendOtpDto): Promise<{ message: string }>;
  driverVerifyOtp(dto: VerifyOTPDto): Promise<{ message: string; tokens: TokenPair; latest: boolean }>;
  getCurrentUserProfile(accountId: string): Promise<any>;
  checkEmailExists(email: string, role?: UserRoles): Promise<{ exists: boolean; role?: UserRoles; message: string }>;
}

export interface ITokenService {
  generateAccessToken(payload: TokenPayload): string;
  generateRefreshToken(payload: TokenPayload): string;
  generateResetToken(payload: any): string;
  verifyToken(token: string): TokenPayload;
  verifyResetToken(token: string): any;
}

export interface ISessionService {
  createSession(account: Account, tokens: TokenPair): Promise<void>;
  invalidateSession(token: string): Promise<void>;
  refreshSession(refreshToken: string): Promise<Account>;
}

export interface IPasswordService {
  hash(password: string): Promise<string>;
  compare(password: string, hash: string): Promise<boolean>;
}

export interface ILogoutService {
  execute(token: string): Promise<void>;
}

// Data Transfer Objects
export interface TokenPayload {
  sub: string;
  loginId: string;
  roles?: UserRoles;
}

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

export interface AuthResult {
  account: Account;
  tokens: TokenPair;
}


