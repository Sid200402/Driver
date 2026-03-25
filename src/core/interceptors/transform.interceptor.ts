/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { RESPONSE_MESSAGE_KEY } from '../decorators/response-message.decorator';
import { MESSAGE_CODES } from '../../shared/constants/message-codes';
import { MessageType } from '../../shared/enums/message-type.enum';
import { createSuccessResponse, type IApiResponse } from '../../shared/utils/response.util';

interface ResponseWithStatus {
  statusCode?: number;
}

@Injectable()
export class TransformInterceptor<T>
  implements NestInterceptor<T, IApiResponse<T>>
{
  constructor(private reflector: Reflector) {}

  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<IApiResponse<T>> {
    const messageCode = this.reflector.get<string>(
      RESPONSE_MESSAGE_KEY,
      context.getHandler(),
    );

    return next.handle().pipe(
      map((responseData: any) => {
        const data = responseData?.data !== undefined ? responseData.data : responseData;
        
        if (messageCode && MESSAGE_CODES[messageCode]) {
          return createSuccessResponse(
            MESSAGE_CODES[messageCode],
            MessageType.SUCCESS,
            data,
          );
        }

        return createSuccessResponse(
          MESSAGE_CODES.SUCCESS,
          MessageType.SUCCESS,
          data,
        );
      }),
    );
  }
}


