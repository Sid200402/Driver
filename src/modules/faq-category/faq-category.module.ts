/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { FaqCategory } from './entities/faq-category.entity';
import { FaqCategoryController } from './faq-category.controller';
import { FaqCategoryService } from './faq-category.service';

@Module({
  imports: [TypeOrmModule.forFeature([FaqCategory])],
  controllers: [FaqCategoryController],
  providers: [FaqCategoryService],
  exports: [FaqCategoryService],
})
export class FaqCategoryModule {}
