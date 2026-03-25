/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EmailController } from './email.controller';
import { EmailService } from './email.service';
import { EmailTemplateService } from './email-template.service';
import { EmailConfig } from './entities/email-config.entity';
import { EmailTemplate } from './entities/email-template.entity';
import { GlobalParameter } from '../global-parameters/entities/global-parameter.entity';

@Module({
  imports: [TypeOrmModule.forFeature([EmailConfig, EmailTemplate, GlobalParameter])],
  controllers: [EmailController],
  providers: [
    EmailService,
    {
      provide: 'IEmailService',
      useClass: EmailService,
    },
    EmailTemplateService,
  ],
  exports: [EmailService, 'IEmailService'],
})
export class EmailModule {}

