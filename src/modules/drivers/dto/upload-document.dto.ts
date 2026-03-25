/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsString } from 'class-validator';
import { DocumentType } from '../../../shared/enums/document-type.enum';

export class UploadDocumentDto {
  @ApiProperty({ enum: DocumentType, description: 'Document type' })
  @IsEnum(DocumentType)
  documentType: DocumentType;
  
  @ApiProperty({ description: 'Document front side image URL' })
  @IsString()
  frontImageUrl: string;

  @ApiProperty({ description: 'Document back side image URL' })
  @IsString()
  backImageUrl: string;
}

