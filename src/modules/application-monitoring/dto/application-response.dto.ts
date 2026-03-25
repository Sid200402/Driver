/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { ApplicationStatus } from '../../../shared/enums/application-status.enum';
import { DriverActiveStatus } from '../../../shared/enums/driver-active-status.enum';
import { UserStatus } from '../../../shared/enums/status.enum';
import { DocumentType } from '../../../shared/enums/document-type.enum';

class StateNestedDto {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  name: string;
}

class CityNestedDto {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  name: string;
}

class PincodeNestedDto {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  pincode: string;
}

class VehicleTypeNestedDto {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  name: string;
}

class TransmissionTypeNestedDto {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  type: string;
}

class DriverLicenseNestedDto {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  drivingLicNo: string;

  @ApiProperty()
  @Expose()
  yearOfReg: number;

  @ApiPropertyOptional({ type: () => StateNestedDto })
  @Expose()
  @Type(() => StateNestedDto)
  stateOfAuthority?: StateNestedDto;

  @ApiPropertyOptional({ type: () => VehicleTypeNestedDto })
  @Expose()
  @Type(() => VehicleTypeNestedDto)
  vehicleType?: VehicleTypeNestedDto;

  @ApiPropertyOptional({ type: () => TransmissionTypeNestedDto })
  @Expose()
  @Type(() => TransmissionTypeNestedDto)
  transmissionType?: TransmissionTypeNestedDto;
}

class DriverDocumentNestedDto {
  @ApiProperty()
  @Expose()
  documentType: string;

  @ApiPropertyOptional()
  @Expose()
  id?: string;

  @ApiPropertyOptional()
  @Expose()
  frontImageUrl?: string;

  @ApiPropertyOptional()
  @Expose()
  backImageUrl?: string;

  @ApiPropertyOptional()
  @Expose()
  verificationStatus?: string;

  @ApiPropertyOptional()
  @Expose()
  rejectionReason?: string;

  @ApiPropertyOptional()
  @Expose()
  verifiedAt?: Date;

  @ApiPropertyOptional()
  @Expose()
  createdAt?: Date;

  @ApiProperty()
  @Expose()
  isUploaded: boolean;
}

class DriverNestedDto {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  name: string;

  @ApiPropertyOptional()
  @Expose()
  address?: string;

  @ApiPropertyOptional()
  @Expose()
  selfieUrl?: string;

  @ApiPropertyOptional()
  @Expose()
  dateOfBirth?: Date;

  @ApiProperty({ enum: DriverActiveStatus })
  @Expose()
  activeStatus: DriverActiveStatus;

  @ApiProperty()
  @Expose()
  isVerified: boolean;

  @ApiProperty()
  @Expose()
  rating: number;

  @ApiProperty()
  @Expose()
  totalRides: number;

  @ApiPropertyOptional({ type: () => StateNestedDto })
  @Expose()
  @Type(() => StateNestedDto)
  state?: StateNestedDto;

  @ApiPropertyOptional({ type: () => CityNestedDto })
  @Expose()
  @Type(() => CityNestedDto)
  city?: CityNestedDto;

  @ApiPropertyOptional({ type: () => PincodeNestedDto })
  @Expose()
  @Type(() => PincodeNestedDto)
  pincode?: PincodeNestedDto;

  @ApiPropertyOptional({ type: () => DriverLicenseNestedDto })
  @Expose()
  @Type(() => DriverLicenseNestedDto)
  license?: DriverLicenseNestedDto;

  @ApiPropertyOptional({ type: [DriverDocumentNestedDto] })
  @Expose()
  @Type(() => DriverDocumentNestedDto)
  documents?: DriverDocumentNestedDto[];
}

class AccountNestedDto {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  userId: string;

  @ApiProperty()
  @Expose()
  loginId: string;

  @ApiProperty()
  @Expose()
  email: string;

  @ApiProperty()
  @Expose()
  phoneNumber: string;

  @ApiProperty({ enum: UserStatus })
  @Expose()
  status: UserStatus;

  @ApiPropertyOptional()
  @Expose()
  deviceId?: string;

  @ApiPropertyOptional()
  @Expose()
  fcmToken?: string;

  @ApiProperty()
  @Expose()
  roles: string;

  @ApiProperty()
  @Expose()
  userSegment: string;

  @ApiProperty()
  @Expose()
  createdAt: Date;

  @ApiProperty()
  @Expose()
  updatedAt: Date;
}

export class ApplicationDetailResponseDto {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty({ enum: ApplicationStatus })
  @Expose()
  status: ApplicationStatus;

  @ApiPropertyOptional()
  @Expose()
  remarks?: string;

  @ApiPropertyOptional()
  @Expose()
  reviewedBy?: string;

  @ApiPropertyOptional()
  @Expose()
  reviewedAt?: Date;

  @ApiPropertyOptional()
  @Expose()
  submittedAt?: Date;

  @ApiProperty()
  @Expose()
  createdAt: Date;

  @ApiProperty({ type: () => DriverNestedDto })
  @Expose()
  @Type(() => DriverNestedDto)
  driver: DriverNestedDto;

  @ApiProperty({ type: () => AccountNestedDto })
  @Expose()
  @Type(() => AccountNestedDto)
  account: AccountNestedDto;

  @ApiProperty({
    description: 'Registration step progress',
    example: { completedSteps: 3, totalSteps: 4, progressPercentage: 75 }
  })
  @Expose()
  registrationProgress: {
    completedSteps: number;
    totalSteps: number;
    progressPercentage: number;
  };
}

export class ApplicationListResponseDto {
  @ApiProperty({ type: [ApplicationDetailResponseDto] })
  @Expose()
  @Type(() => ApplicationDetailResponseDto)
  result: ApplicationDetailResponseDto[];

  @ApiProperty()
  @Expose()
  count: number;
}

