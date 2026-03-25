/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean, IsString, IsOptional } from 'class-validator';

export class VerifyDocumentDto {
  @ApiProperty({ description: 'Verification status' })
  @IsBoolean()
  isVerified: boolean;

  @ApiProperty({ description: 'Rejection reason (if rejected)', required: false })
  @IsOptional()
  @IsString()
  rejectionReason?: string;
}

export class ReuploadDocumentDto {
  @ApiProperty({ description: 'New document front side image URL' })
  @IsString()
  frontImageUrl: string;

  @ApiProperty({ description: 'New document back side image URL' })
  @IsString()
  backImageUrl: string;
}
