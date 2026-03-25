/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty } from 'class-validator';

export class ImportCsvDto {
  @ApiProperty({ type: 'string', format: 'binary', description: 'CSV file to import' })
  @IsNotEmpty()
  file: any;
}

export class ImportResultDto {
  @ApiProperty()
  totalRecords: number;

  @ApiProperty()
  successfulImports: number;

  @ApiProperty()
  failedImports: number;

  @ApiProperty({ type: [String] })
  errors: string[];
}