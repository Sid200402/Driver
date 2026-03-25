/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable, NestInterceptor, ExecutionContext, CallHandler } from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

@Injectable()
export class FileDownloadInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    return next.handle().pipe(
      map((data) => {
        if (data && data.data && data.contentType && data.filename) {
          const response = context.switchToHttp().getResponse();
          response.header('Content-Type', data.contentType);
          response.header('Content-Disposition', `attachment; filename="${data.filename}"`);
          response.header('Content-Length', Buffer.byteLength(data.data).toString());
          response.send(data.data);
          return;
        }
        return data;
      }),
    );
  }
}