/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable, Logger } from '@nestjs/common';
import { SessionService } from './session.service';

@Injectable()
export class SessionCleanupService {
  private readonly logger = new Logger(SessionCleanupService.name);

  constructor(private readonly sessionService: SessionService) {}

  async cleanupExpiredSessions() {
    try {
      await this.sessionService.cleanupExpiredSessions();
      this.logger.log('Expired sessions cleaned up successfully');
    } catch (error) {
      this.logger.error('Failed to cleanup expired sessions', error);
    }
  }
}