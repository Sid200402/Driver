/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import {
  BaseResponseDto,
  PaginatedResponseDto,
} from '../../../shared/dto/base-response.dto';
import { Gender } from '../../../shared/enums/gender.enum';
import { UserSegmentType } from '../../../shared/enums/promo-code.enum';

export class UserDetailResponseDto extends BaseResponseDto {
  @ApiProperty()
  @Expose()
  firstName: string;

  @ApiProperty()
  @Expose()
  middleName: string;

  @ApiProperty()
  @Expose()
  lastName: string;

  @ApiPropertyOptional()
  @Expose()
  dateOfBirth: Date;

  @ApiPropertyOptional({ enum: Gender })
  @Expose()
  gender: Gender;

  @ApiPropertyOptional()
  @Expose()
  profilePicture: string;

  @ApiProperty()
  @Expose()
  accountId: string;

  @ApiPropertyOptional()
  @Expose()
  account: {
    id: string;
    loginId: string;
    email: string;
    phoneNumber: string;
    roles: string;
    status: string;
  };
}

export class UserDetailNestedDto {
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

  @ApiPropertyOptional()
  @Expose()
  dateOfBirth: Date;

  @ApiPropertyOptional({ enum: Gender })
  @Expose()
  gender: Gender;

  @ApiPropertyOptional()
  @Expose()
  profilePicture: string;

  @ApiPropertyOptional()
  @Expose()
  bio: string;

  @ApiProperty()
  @Expose()
  accountId: string;

  @ApiProperty()
  @Expose()
  totalRides: number;

  @ApiProperty()
  @Expose()
  totalHours: number;

  @ApiProperty()
  @Expose()
  rating: number;

  @ApiProperty()
  @Expose()
  totalExpense: number;
}

export class UserDetailDto {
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

  @ApiProperty()
  @Expose()
  roles: string;

  @ApiProperty()
  @Expose()
  status: string;

  @ApiProperty({ enum: UserSegmentType })
  @Expose()
  userSegment: UserSegmentType;

  @ApiProperty()
  @Expose()
  createdAt: Date;

  @ApiProperty()
  @Expose()
  updatedAt: Date;

  @ApiProperty({ type: () => UserDetailNestedDto })
  @Expose()
  @Type(() => UserDetailNestedDto)
  userDetail: UserDetailNestedDto;
}

export class UserListResponseDto {
  @ApiProperty({ type: [UserDetailDto] })
  @Expose()
  @Type(() => UserDetailDto)
  result: UserDetailDto[];

  @ApiProperty()
  @Expose()
  count: number;
}


