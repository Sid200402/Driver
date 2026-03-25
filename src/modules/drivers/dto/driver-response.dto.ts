/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { BaseResponseDto } from '../../../shared/dto/base-response.dto';
import { DriverActiveStatus } from '../../../shared/enums/driver-active-status.enum';
import { Gender } from '../../../shared/enums/gender.enum';
import { UserSegmentType } from '../../../shared/enums/promo-code.enum';

export class WalletNestedDto {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  balance: number;

  @ApiProperty()
  @Expose()
  totalRecharged: number;

  @ApiProperty()
  @Expose()
  totalDeducted: number;

  @ApiPropertyOptional()
  @Expose()
  lastRechargeDate?: Date;

  @ApiProperty()
  @Expose()
  status: string;
}

export class StateNestedDto {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  name: string;
}

export class CityNestedDto {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  name: string;
}

export class PincodeNestedDto {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  pincode: string;
}

export class VehicleTypeNestedDto {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  name: string;
}

export class TransmissionTypeNestedDto {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  type: string;
}

export class DriverLicenseNestedDto {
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

export class ServiceTypeNestedDto {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  name: string;
}

export class DriverServiceNestedDto {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty({ type: () => ServiceTypeNestedDto })
  @Expose()
  @Type(() => ServiceTypeNestedDto)
  serviceType: ServiceTypeNestedDto;

  @ApiProperty({ type: () => TransmissionTypeNestedDto })
  @Expose()
  @Type(() => TransmissionTypeNestedDto)
  transmissionType: TransmissionTypeNestedDto;

  @ApiProperty({ type: () => VehicleTypeNestedDto })
  @Expose()
  @Type(() => VehicleTypeNestedDto)
  vehicleType: VehicleTypeNestedDto;
}

export class DriverDocumentNestedDto {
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

export class DriverResponseDto extends BaseResponseDto {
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

  @ApiPropertyOptional({ enum: Gender })
  @Expose()
  gender?: Gender;

  @ApiPropertyOptional()
  @Expose()
  authorizationCategory?: string;

  @ApiProperty({ enum: DriverActiveStatus })
  @Expose()
  activeStatus: DriverActiveStatus;

  @ApiProperty()
  @Expose()
  isVerified: boolean;

  @ApiProperty()
  @Expose()
  termsAccepted: boolean;

  @ApiProperty()
  @Expose()
  rating: number;

  @ApiProperty()
  @Expose()
  totalRides: number;

  @ApiProperty()
  @Expose()
  totalHours: number;

  @ApiProperty()
  @Expose()
  totalIncome: number;

  @ApiProperty()
  @Expose()
  accountId: string;

  @ApiPropertyOptional()
  @Expose()
  stateId?: string;

  @ApiPropertyOptional()
  @Expose()
  cityId?: string;

  @ApiPropertyOptional()
  @Expose()
  pincodeId?: string;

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

  @ApiPropertyOptional({ type: [DriverServiceNestedDto] })
  @Expose()
  @Type(() => DriverServiceNestedDto)
  driverServices?: DriverServiceNestedDto[];
}

export class DriverDetailDto {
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

  @ApiProperty({ required: false })
  @Expose()
  createdBy: string;

  @ApiProperty({ required: false })
  @Expose()
  updatedBy: string;

  @ApiProperty({ required: false })
  @Expose()
  deletedBy: string;

  @ApiProperty({ type: () => DriverResponseDto })
  @Expose()
  @Type(() => DriverResponseDto)
  driver: DriverResponseDto;

  @ApiPropertyOptional({ type: () => WalletNestedDto })
  @Expose()
  @Type(() => WalletNestedDto)
  wallet?: WalletNestedDto;
}

export class DriverListResponseDto {
  @ApiProperty({ type: [DriverDetailDto] })
  @Expose()
  @Type(() => DriverDetailDto)
  result: DriverDetailDto[];

  @ApiProperty()
  @Expose()
  count: number;
}

export class DriverByIdResponseDto extends DriverDetailDto {}
