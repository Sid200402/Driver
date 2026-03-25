/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { FastifyReply } from 'fastify';
import { QueryFailedError } from 'typeorm';
import { MESSAGE_CODES } from '../../shared/constants/message-codes';
import { MessageType } from '../../shared/enums/message-type.enum';
import { CustomException } from '../../shared/exceptions/custom.exception';
import {
  createErrorResponse,
  type IApiResponse,
} from '../../shared/utils/response.util';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<FastifyReply>();
    const request = ctx.getRequest();

    const errorDetails = this.getErrorDetails(exception);

    // Log 500 errors for debugging
    if (errorDetails.status === HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(
        `Internal Server Error: ${request.method} ${request.url}`,
        exception instanceof Error ? exception.stack : JSON.stringify(exception)
      );
    }

    void response.status(errorDetails.status).send(errorDetails.errorResponse);
  }

  private getErrorDetails(exception: unknown): {
    status: number;
    errorResponse: IApiResponse;
  } {
    if (exception instanceof CustomException) {
      return {
        status: exception.getStatus(),
        errorResponse: createErrorResponse(
          exception.messageCode,
          exception.messageType,
        ),
      };
    }

    // Handle database constraint violations
    if (exception instanceof QueryFailedError) {
      const error = exception as any;
      
      // PostgreSQL unique constraint violation
      if (error.code === '23505') {
        let message = 'Duplicate entry found';
        
        // Check for specific constraint names
        if (error.constraint) {
          if (error.constraint.includes('email') || error.detail?.includes('email')) {
            message = 'Email address already exists';
          } else if (error.constraint.includes('phone') || error.detail?.includes('phone')) {
            message = 'Phone number already exists';
          } else if (error.constraint.includes('username') || error.detail?.includes('username')) {
            message = 'Username already exists';
          }
        }
        
        return {
          status: HttpStatus.CONFLICT,
          errorResponse: {
            success: false,
            messageId: 'DUPLICATE_ENTRY',
            message,
            messageType: MessageType.ERROR,
            data: null,
          },
        };
      }
      
      // PostgreSQL foreign key constraint violation
      if (error.code === '23503') {
        return {
          status: HttpStatus.BAD_REQUEST,
          errorResponse: {
            success: false,
            messageId: 'FOREIGN_KEY_VIOLATION',
            message: 'Referenced record does not exist',
            messageType: MessageType.ERROR,
            data: null,
          },
        };
      }
      
      // PostgreSQL check constraint violation
      if (error.code === '23514') {
        return {
          status: HttpStatus.BAD_REQUEST,
          errorResponse: {
            success: false,
            messageId: 'CHECK_CONSTRAINT_VIOLATION',
            message: 'Data validation failed',
            messageType: MessageType.ERROR,
            data: null,
          },
        };
      }
    }

    if (exception instanceof HttpException) {
      const response = exception.getResponse();
      const status = exception.getStatus();
      
      let errors: string[] = [];
      
      if (typeof response === 'object' && 'message' in response) {
        errors = Array.isArray(response.message)
          ? response.message
          : [response.message];
      } else if (typeof response === 'string') {
        errors = [response];
      }

      return {
        status,
        errorResponse: {
          ...createErrorResponse(
            MESSAGE_CODES.VALIDATION_ERROR,
            MessageType.ERROR,
          ),
          message: errors.length > 0 ? errors[0] : 'Validation failed',
          data: { errors },
        },
      };
    }

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      errorResponse: createErrorResponse(
        MESSAGE_CODES.INTERNAL_ERROR,
        MessageType.ERROR,
      ),
    };
  }
}


