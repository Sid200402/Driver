/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import type { UserStatus } from '../../../shared/enums/status.enum';
import type { UserSegmentType } from '../../../shared/enums/promo-code.enum';
import type { DriverActiveStatus } from '../../../shared/enums/driver-active-status.enum';
import type { AccountQueryDto } from '../dto/account-query.dto';
import type { CreateUserDto } from '../dto/create-user.dto';
import type { CreateDriverDto } from '../dto/CreateDriver.dto';
import type { UpdateAccountByUserDto } from '../dto/account-update.dto';

export interface IAccountsService {
  createUser(createUserDto: CreateUserDto): Promise<{ accountId: string; userId: string; email: string; loginId: string }>;
  createDriver(createDriverDto: CreateDriverDto): Promise<{ accountId: string; userId: string; email: string; loginId: string }>;
  findAll(query: AccountQueryDto): Promise<{ result: any[]; count: number }>;
  findById(id: string): Promise<any>;
  findUserProfile(id: string): Promise<any>;
  findDriverProfile(id: string): Promise<any>;
  findAdminProfile(id: string): Promise<any>;
  findAllUsers(query: AccountQueryDto): Promise<{ result: any[]; count: number }>;
  findAllDrivers(query: AccountQueryDto): Promise<{ result: any[]; count: number }>;
  findUserById(id: string): Promise<any>;
  findDriverById(id: string): Promise<any>;
  updateByUser(id: string, updateDto: UpdateAccountByUserDto): Promise<void>;
  updateUserStatus(id: string, status: UserStatus, updatedBy: string): Promise<void>;
  updateDriverStatus(id: string, status: UserStatus, updatedBy: string): Promise<void>;
  updateDriverVerification(id: string, isVerified: boolean, updatedBy: string): Promise<void>;
  updateDriverActiveStatus(id: string, activeStatus: DriverActiveStatus, updatedBy: string): Promise<void>;
  updateUserDetails(id: string, updateData: any, updatedBy: string): Promise<void>;
  updateDriverDetails(id: string, updateData: any, updatedBy: string): Promise<void>;
  updateUserSegment(id: string, userSegment: UserSegmentType, updatedBy: string): Promise<void>;
  suspendUser(id: string, dto: { reason: string; notes?: string }, updatedBy: string): Promise<void>;
  activateUser(id: string, dto: { notes?: string }, updatedBy: string): Promise<void>;
  suspendDriver(id: string, dto: { reason: string; notes?: string }, updatedBy: string): Promise<void>;
  activateDriver(id: string, dto: { notes?: string }, updatedBy: string): Promise<void>;
  deleteAccount(id: string, dto: { reason: string; notes?: string }, updatedBy: string): Promise<void>;
  getUsersCount(): Promise<{ totalUsers: number; activeUsers: number; inactiveUsers: number }>;
  getDriversCount(): Promise<{ totalDrivers: number; activeDrivers: number; verifiedDrivers: number; offlineDrivers: number; onlineDrivers: number }>;
  getDetailedAccountInfo(id: string): Promise<any>;
}


