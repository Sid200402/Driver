/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, IsBoolean } from 'class-validator';
import { QueryBaseDto } from '../../../shared/dto/query-base.dto';
import { ApplicationStatus } from '../../../shared/enums/application-status.enum';
import { DocumentVerificationStatus } from '../../../shared/enums/document-verification-status.enum';

export class ApplicationQueryDto extends QueryBaseDto {
  @ApiPropertyOptional({ description: 'Search keyword' })
  @IsOptional()
  @IsString()
  keyword?: string;

  @ApiPropertyOptional({ enum: ApplicationStatus, description: 'Application status' })
  @IsOptional()
  @IsEnum(ApplicationStatus)
  status?: ApplicationStatus;
}

export class UpdateApplicationStatusDto {
  @ApiProperty({ enum: ApplicationStatus, description: 'Application status' })
  @IsEnum(ApplicationStatus)
  status: ApplicationStatus;

  @ApiPropertyOptional({ description: 'Review remarks' })
  @IsOptional()
  @IsString()
  remarks: string;
}

export class GranularApprovalDto {
  @ApiPropertyOptional({ description: 'Approve basic details' })
  @IsOptional()
  basicDetailsApproved?: boolean;

  @ApiPropertyOptional({ description: 'Basic details rejection reason' })
  @IsOptional()
  @IsString()
  basicDetailsRejectionReason?: string;

  @ApiPropertyOptional({ description: 'Approve documents' })
  @IsOptional()
  documentsApproved?: boolean;

  @ApiPropertyOptional({ description: 'Documents rejection reason' })
  @IsOptional()
  @IsString()
  documentsRejectionReason?: string;

  @ApiPropertyOptional({ description: 'Approve experience/license' })
  @IsOptional()
  experienceLicenseApproved?: boolean;

  @ApiPropertyOptional({ description: 'Experience/license rejection reason' })
  @IsOptional()
  @IsString()
  experienceLicenseRejectionReason?: string;

  @ApiPropertyOptional({ description: 'Approve address' })
  @IsOptional()
  addressApproved?: boolean;

  @ApiPropertyOptional({ description: 'Address rejection reason' })
  @IsOptional()
  @IsString()
  addressRejectionReason?: string;

  @ApiPropertyOptional({ description: 'Approve selfie' })
  @IsOptional()
  selfieApproved?: boolean;

  @ApiPropertyOptional({ description: 'Selfie rejection reason' })
  @IsOptional()
  @IsString()
  selfieRejectionReason?: string;

  @ApiPropertyOptional({ description: 'Resubmission allowed in days (0=instant, 2=after 2 days, 45=after 45 days)' })
  @IsOptional()
  resubmissionDays?: number;
}

export class AcceptAgreementDto {
  @ApiProperty({ description: 'Agreement accepted' })
  @IsBoolean()
  agreementAccepted: boolean;
}

export class UpdateDocumentStatusDto {
  @ApiProperty({ enum: DocumentVerificationStatus, description: 'Document verification status - APPROVED or REJECTED' })
  @IsEnum(DocumentVerificationStatus)
  verificationStatus: DocumentVerificationStatus;

  @ApiPropertyOptional({ description: 'Rejection reason (required when status is REJECTED)' })
  @IsOptional()
  @IsString()
  rejectionReason?: string;
}

export class RejectSectionDto {
  @ApiProperty({ description: 'Section to reject', enum: ['basicDetails', 'documents', 'experienceLicense', 'address', 'selfie'] })
  @IsEnum(['basicDetails', 'documents', 'experienceLicense', 'address', 'selfie'])
  section: 'basicDetails' | 'documents' | 'experienceLicense' | 'address' | 'selfie';

  @ApiProperty({ description: 'Rejection reason' })
  @IsString()
  rejectionReason: string;

  @ApiPropertyOptional({ description: 'Resubmission allowed in days (0=instant, 2=after 2 days, 45=after 45 days)' })
  @IsOptional()
  resubmissionDays?: number;
}

export class RejectApplicationDto {
  @ApiProperty({ description: 'Rejection remarks' })
  @IsString()
  remarks: string;

  @ApiPropertyOptional({ description: 'Resubmission allowed in days (0=instant, 2=after 2 days, 45=after 45 days)' })
  @IsOptional()
  resubmissionDays?: number;
}

