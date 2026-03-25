/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { UserRoles } from '../../../shared/enums/accouts.enum';
import { UserStatus } from '../../../shared/enums/status.enum';
import { UserSegmentType } from '../../../shared/enums/promo-code.enum';

export class AccountResponseDto {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  loginId: string;

  @ApiProperty()
  @Expose()
  userId: string;

  @ApiProperty()
  @Expose()
  email: string;

  @ApiProperty({ enum: UserRoles })
  @Expose()
  roles: UserRoles;

  @ApiProperty({ enum: UserStatus })
  @Expose()
  status: UserStatus;

  @ApiProperty()
  @Expose()
  createdAt: Date;

  @ApiProperty()
  @Expose()
  updatedAt: Date;
}

export class AccountListResponseDto {
  @ApiProperty({ type: [AccountResponseDto] })
  @Expose()
  result: AccountResponseDto[];

  @ApiProperty()
  @Expose()
  count: number;
}

export class UsersCountResponseDto {
  @ApiProperty()
  @Expose()
  statusCode: number;

  @ApiProperty()
  @Expose()
  message: string;

  @ApiProperty({
    type: 'object',
    properties: {
      totalUsers: { type: 'number' },
      activeUsers: { type: 'number' },
      inactiveUsers: { type: 'number' },
    },
  })
  @Expose()
  data: {
    totalUsers: number;
    activeUsers: number;
    inactiveUsers: number;
  };
}

export class DriversCountResponseDto {
  @ApiProperty()
  @Expose()
  statusCode: number;

  @ApiProperty()
  @Expose()
  message: string;

  @ApiProperty({
    type: 'object',
    properties: {
      totalDrivers: { type: 'number' },
      activeDrivers: { type: 'number' },
      verifiedDrivers: { type: 'number' },
      offlineDrivers: { type: 'number' },
      onlineDrivers: { type: 'number' },
    },
  })
  @Expose()
  data: {
    totalDrivers: number;
    activeDrivers: number;
    verifiedDrivers: number;
    offlineDrivers: number;
    onlineDrivers: number;
  };
}

export class DetailedAccountResponseDto {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  loginId: string;

  @ApiProperty()
  @Expose()
  email: string;

  @ApiProperty({ enum: UserRoles })
  @Expose()
  roles: UserRoles;

  @ApiProperty({ enum: UserStatus })
  @Expose()
  status: UserStatus;

  @ApiProperty({ enum: UserSegmentType })
  @Expose()
  userSegment: UserSegmentType;

  @ApiProperty()
  @Expose()
  createdAt: Date;

  @ApiProperty()
  @Expose()
  updatedAt: Date;
}

class UserDetailDto {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  firstName: string;

  @ApiProperty()
  @Expose()
  middleName: string;

  @ApiProperty()
  @Expose()
  lastName: string;

  @ApiProperty()
  @Expose()
  dateOfBirth: Date;

  @ApiProperty()
  @Expose()
  gender: string;

  @ApiProperty()
  @Expose()
  profilePicture: string;

  @ApiProperty()
  @Expose()
  bio: string;

  @ApiProperty()
  @Expose()
  totalRides: number;

  @ApiProperty()
  @Expose()
  totalExpense: number;
}

export class UserByIdResponseDto {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  loginId: string;

  @ApiProperty()
  @Expose()
  userId: string;

  @ApiProperty()
  @Expose()
  email: string;

  @ApiProperty()
  @Expose()
  phoneNumber: string;

  @ApiProperty({ enum: UserRoles })
  @Expose()
  roles: UserRoles;

  @ApiProperty({ enum: UserStatus })
  @Expose()
  status: UserStatus;

  @ApiProperty({ enum: UserSegmentType })
  @Expose()
  userSegment: UserSegmentType;

  @ApiProperty()
  @Expose()
  createdAt: Date;

  @ApiProperty()
  @Expose()
  updatedAt: Date;

  @ApiProperty({ required: false })
  @Expose()
  createdBy: string;

  @ApiProperty({ required: false })
  @Expose()
  updatedBy: string;

  @ApiProperty({ required: false })
  @Expose()
  deletedBy: string;

  @ApiProperty({ type: UserDetailDto })
  @Expose()
  @Type(() => UserDetailDto)
  userDetail: UserDetailDto;
}
