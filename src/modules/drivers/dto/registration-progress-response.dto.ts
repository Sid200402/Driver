/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';
import { RegistrationStep } from '../../../shared/enums/registration-step.enum';
import { ApplicationStatus } from '../../../shared/enums/application-status.enum';

export class CompletedStepsDto {
  @ApiProperty({ description: 'OTP verification completed' })
  @Expose()
  otpVerified: boolean;

  @ApiProperty({ description: 'Basic profile completed' })
  @Expose()
  basicProfile: boolean;

  @ApiProperty({ description: 'Address details completed' })
  @Expose()
  addressDetails: boolean;

  @ApiProperty({ description: 'Experience info completed' })
  @Expose()
  experienceInfo: boolean;

  @ApiProperty({ description: 'Driver services configured' })
  @Expose()
  driverServices: boolean;

  @ApiProperty({ description: 'Documents uploaded (minimum 3)' })
  @Expose()
  documentsUploaded: boolean;

  @ApiProperty({ description: 'Selfie uploaded' })
  @Expose()
  selfieUploaded: boolean;

  @ApiProperty({ description: 'Terms and conditions accepted' })
  @Expose()
  termsAccepted: boolean;
}

export class RegistrationProgressResponseDto {
  @ApiProperty({ enum: RegistrationStep, description: 'Current registration step' })
  @Expose()
  currentStep: RegistrationStep;

  @ApiProperty({ enum: ApplicationStatus, description: 'Application status' })
  @Expose()
  status: ApplicationStatus;

  @ApiProperty({ description: 'Registration progress percentage (0-100)', minimum: 0, maximum: 100 })
  @Expose()
  progress: number;

  @ApiProperty({ type: CompletedStepsDto, description: 'Completed steps details' })
  @Expose()
  completedSteps: CompletedStepsDto;
}
