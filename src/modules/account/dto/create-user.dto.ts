/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsOptional, IsString, MinLength, IsEnum, IsDateString, IsPhoneNumber } from 'class-validator';
import { Gender } from '../../../shared/enums/gender.enum';

export class CreateUserDto {
  @ApiProperty({ description: 'Email address' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiProperty({ description: 'Password (minimum 6 characters)' })
  @IsNotEmpty()
  @IsString()
  @MinLength(6)
  password: string;

  @ApiProperty({ description: 'First name' })
  @IsNotEmpty()
  @IsString()
  firstName: string;

  @ApiProperty({ description: 'Middle name', required: false })
  @IsOptional()
  @IsString()
  middleName: string;

  @ApiProperty({ description: 'Last name' })
  @IsNotEmpty()
  @IsString()
  lastName: string;

  @ApiProperty({ description: 'Phone number (will be used as login ID)' })
  @IsNotEmpty()
  @IsString()
  phone: string;

  @ApiProperty({ description: 'Date of birth', required: false })
  @IsOptional()
  @IsDateString()
  dateOfBirth: string;

  @ApiProperty({ description: 'Gender', enum: Gender, required: false })
  @IsOptional()
  @IsEnum(Gender)
  gender: Gender;

  @ApiProperty({ description: 'Profile picture URL', required: false })
  @IsOptional()
  @IsString()
  profilePicture: string;

  @ApiProperty({ description: 'Bio/Description', required: false })
  @IsOptional()
  @IsString()
  bio: string;

  @ApiProperty({ description: 'Address', required: false })
  @IsOptional()
  @IsString()
  address: string;

  @ApiProperty({ description: 'City ID', required: false })
  @IsOptional()
  @IsString()
  cityId: string;

  @IsOptional()
  @IsString()
  createdBy: string;
}

export class CreateUserResponseDto {
  @ApiProperty({ description: 'Created user account ID' })
  accountId: string;

  @ApiProperty({ description: 'Generated user ID' })
  userId: string;

  @ApiProperty({ description: 'User email' })
  email: string;

  @ApiProperty({ description: 'User login ID' })
  loginId: string;
}

