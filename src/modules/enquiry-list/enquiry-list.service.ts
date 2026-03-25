/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EnquiryList } from './entities/enquiry-list.entity';

@Injectable()
export class EnquiryListService {
  constructor(
    @InjectRepository(EnquiryList)
    private readonly enquiryListRepository: Repository<EnquiryList>,
  ) {}

  async findAll(): Promise<EnquiryList[]> {
    return this.enquiryListRepository.find();
  }
}
