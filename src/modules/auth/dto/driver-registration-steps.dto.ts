/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';
import { Gender } from '../../../shared/enums/gender.enum';

export class DriverBasicProfileDto {
  @ApiProperty({ description: 'First name', maxLength: 100 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @ApiProperty({ description: 'Gender', enum: Gender })
  @IsEnum(Gender)
  gender: Gender;

  @ApiProperty({ description: 'Date of birth' })
  @IsDateString()
  dateOfBirth: string;

  @ApiProperty({ description: 'Email address', maxLength: 100 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  email: string;
}

export class DriverAddressDto {
  @ApiProperty({ description: 'Address' })
  @IsString()
  @IsNotEmpty()
  address: string;


  @ApiProperty({ description: 'Pincode ID' })
  @IsUUID()
  @IsNotEmpty()
  pincodeId: string;

  @ApiPropertyOptional({ description: 'State ID' })
  @IsOptional()
  @IsUUID()
  stateId: string;

  @ApiPropertyOptional({ description: 'City ID' })
  @IsOptional()
  @IsUUID()
  cityId: string;
}

export class DriverExperienceDto {
  @ApiProperty({ description: 'Driving license number', maxLength: 50 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  drivingLicNo: string;

  @ApiProperty({ description: 'Year of registration', minimum: 1970 })
  @IsInt()
  @Min(1970)
  @IsNotEmpty()
  yearOfReg: number;

  @ApiProperty({ description: 'State of authority ID' })
  @IsUUID()
  @IsNotEmpty()
  stateOfAuthorityId: string;

  @ApiProperty({ description: 'Vehicle type ID' })
  @IsUUID()
  @IsNotEmpty()
  vehicleTypeId: string;

  @ApiProperty({ description: 'Transmission Type ID' })
  @IsUUID()
  @IsNotEmpty()
  transmissionTypeId: string;
}

export class DriverSelfieDto {
  @ApiProperty({ description: 'Selfie image URL' })
  @IsString()
  @IsNotEmpty()
  selfieUrl: string;
}
