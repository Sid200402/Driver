/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EnquiryList } from './entities/enquiry-list.entity';
import { EnquiryListService } from './enquiry-list.service';

@Module({
  imports: [TypeOrmModule.forFeature([EnquiryList])],
  providers: [EnquiryListService],
  exports: [EnquiryListService],
})
export class EnquiryListModule {}
