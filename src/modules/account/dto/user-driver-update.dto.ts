/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsDateString, IsEmail, IsEnum, IsOptional, IsString, MaxLength, IsArray, IsUUID, ArrayMinSize, ValidateNested, IsNumber, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { DriverActiveStatus } from '../../../shared/enums/driver-active-status.enum';
import { Gender } from '../../../shared/enums/gender.enum';
import { UserStatus } from '../../../shared/enums/status.enum';
import { DocumentType } from '../../../shared/enums/document-type.enum';
import { DocumentVerificationStatus } from '../../../shared/enums/document-verification-status.enum';

export class UpdateUserStatusDto {
  @ApiProperty({ enum: UserStatus, description: 'User account status' })
  @IsEnum(UserStatus)
  status: UserStatus;
}

export class UpdateDriverActiveStatusDto {
  @ApiProperty({ enum: DriverActiveStatus, description: 'Driver active status' })
  @IsEnum(DriverActiveStatus)
  activeStatus: DriverActiveStatus;
}

export class UpdateUserDetailsDto {
  @ApiPropertyOptional({ description: 'First name', maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  firstName: string;

  @ApiPropertyOptional({ description: 'Middle name', maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  middleName: string;

  @ApiPropertyOptional({ description: 'Last name', maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  lastName: string;

  @ApiPropertyOptional({ description: 'Email address' })
  @IsOptional()
  @IsEmail()
  email: string;

  @ApiPropertyOptional({ description: 'Phone number', maxLength: 20 })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  phone: string;

  @ApiPropertyOptional({ description: 'Date of birth' })
  @IsOptional()
  @IsDateString()
  dateOfBirth: string;

  @ApiPropertyOptional({ enum: Gender, description: 'Gender' })
  @IsOptional()
  @IsEnum(Gender)
  gender: Gender;

  @ApiPropertyOptional({ description: 'Profile picture URL' })
  @IsOptional()
  @IsString()
  profilePicture: string;

  @ApiPropertyOptional({ description: 'Bio' })
  @IsOptional()
  @IsString()
  bio: string;
}

export class UpdateDriverDocumentDto {
  @ApiPropertyOptional({ enum: DocumentType, description: 'Document type' })
  @IsOptional()
  @IsEnum(DocumentType)
  documentType: DocumentType;

  @ApiPropertyOptional({ description: 'Front image URL' })
  @IsOptional()
  @IsString()
  frontImageUrl: string;

  @ApiPropertyOptional({ description: 'Back image URL' })
  @IsOptional()
  @IsString()
  backImageUrl: string;

  @ApiPropertyOptional({ enum: DocumentVerificationStatus, description: 'Verification status' })
  @IsOptional()
  @IsEnum(DocumentVerificationStatus)
  verificationStatus: DocumentVerificationStatus;

  @ApiPropertyOptional({ description: 'Rejection reason' })
  @IsOptional()
  @IsString()
  rejectionReason: string;
}

export class UpdateDriverServiceDto {
  @ApiProperty({ description: 'Service type ID' })
  @IsUUID('4')
  serviceTypeId: string;

  @ApiProperty({ description: 'Transmission type ID' })
  @IsUUID('4')
  transmissionTypeId: string;

  @ApiProperty({ description: 'Vehicle type ID' })
  @IsUUID('4')
  vehicleTypeId: string;
}

export class UpdateDriverDetailsDto {
  @ApiPropertyOptional({ description: 'Driver name', maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  name: string;

  @ApiPropertyOptional({ description: 'Email address' })
  @IsOptional()
  @IsEmail()
  email: string;

  @ApiPropertyOptional({ description: 'Phone number', maxLength: 20 })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  phoneNumber: string;

  @ApiPropertyOptional({ description: 'Address' })
  @IsOptional()
  @IsString()
  address: string;

  @ApiPropertyOptional({ description: 'Profile picture URL' })
  @IsOptional()
  @IsString()
  selfieUrl: string;

  @ApiPropertyOptional({ description: 'Date of birth' })
  @IsOptional()
  @IsDateString()
  dateOfBirth: string;

  @ApiPropertyOptional({ enum: Gender, description: 'Gender' })
  @IsOptional()
  @IsEnum(Gender)
  gender: Gender;

  @ApiPropertyOptional({ description: 'Authorization category', maxLength: 50 })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  authorizationCategory: string;

  @ApiPropertyOptional({ description: 'State ID' })
  @IsOptional()
  @IsUUID('4')
  stateId: string;

  @ApiPropertyOptional({ description: 'City ID' })
  @IsOptional()
  @IsUUID('4')
  cityId: string;

  @ApiPropertyOptional({ description: 'Pincode ID' })
  @IsOptional()
  @IsUUID('4')
  pincodeId: string;

  @ApiPropertyOptional({ description: 'Current zone ID' })
  @IsOptional()
  @IsUUID('4')
  currentZoneId: string;

  @ApiPropertyOptional({ description: 'Array of service type IDs', type: [String] })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  serviceTypeIds?: string[];

  @ApiPropertyOptional({ description: 'Array of transmission type IDs', type: [String] })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  transmissionTypeIds?: string[];

  @ApiPropertyOptional({ description: 'Array of vehicle type IDs', type: [String] })
  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  vehicleTypeIds?: string[];

  @ApiPropertyOptional({ description: 'Driver services (alternative to separate arrays)', type: [UpdateDriverServiceDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpdateDriverServiceDto)
  driverServices?: UpdateDriverServiceDto[];

  @ApiPropertyOptional({ description: 'Driving license number', maxLength: 50 })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  drivingLicNo: string;

  @ApiPropertyOptional({ description: 'Year of registration', minimum: 1900, maximum: 2100 })
  @IsOptional()
  @IsNumber()
  @Min(1900)
  @Max(2100)
  yearOfReg: number;

  @ApiPropertyOptional({ description: 'License state of authority ID' })
  @IsOptional()
  @IsUUID('4')
  licenseStateId: string;

  @ApiPropertyOptional({ description: 'License transmission type ID' })
  @IsOptional()
  @IsUUID('4')
  licenseTransmissionTypeId: string;

  @ApiPropertyOptional({ description: 'License vehicle type ID' })
  @IsOptional()
  @IsUUID('4')
  licenseVehicleTypeId: string;

  @ApiPropertyOptional({ description: 'Driver documents', type: [UpdateDriverDocumentDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpdateDriverDocumentDto)
  documents?: UpdateDriverDocumentDto[];
}

export class UpdateDriverProfileDto {
  @ApiPropertyOptional({ description: 'Driver name', maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  name: string;

  @ApiPropertyOptional({ description: 'Email address' })
  @IsOptional()
  @IsEmail()
  email: string;

  @ApiPropertyOptional({ description: 'Address' })
  @IsOptional()
  @IsString()
  address: string;

  @ApiPropertyOptional({ description: 'Profile picture URL' })
  @IsOptional()
  @IsString()
  selfieUrl: string;

  @ApiPropertyOptional({ description: 'Date of birth' })
  @IsOptional()
  @IsDateString()
  dateOfBirth: string;

  @ApiPropertyOptional({ enum: Gender, description: 'Gender' })
  @IsOptional()
  @IsEnum(Gender)
  gender: Gender;

  @ApiPropertyOptional({ description: 'State ID' })
  @IsOptional()
  @IsString()
  stateId: string;

  @ApiPropertyOptional({ description: 'City ID' })
  @IsOptional()
  @IsString()
  cityId: string;

  @ApiPropertyOptional({ description: 'Pincode ID' })
  @IsOptional()
  @IsString()
  pincodeId: string;
}

