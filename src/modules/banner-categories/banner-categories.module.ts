/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { BannerCategoriesController } from './banner-categories.controller';
import { BannerCategoriesService } from './banner-categories.service';
import { BannerCategory } from './entities/banner-category.entity';

@Module({
  imports: [TypeOrmModule.forFeature([BannerCategory])],
  controllers: [BannerCategoriesController],
  providers: [BannerCategoriesService],
  exports: [BannerCategoriesService],
})
export class BannerCategoriesModule {}
