/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { PaginatedResult } from '../../core/interfaces/paginated-result.interface';
import { CacheService } from '../../core/services/cache.service';
import { QueryBuilderService, QueryConfig } from '../../core/services/query-builder.service';
import { MESSAGE_CODES } from '../../shared/constants/message-codes';
import { EmailTemplateCategory, EmailTemplateType } from '../../shared/enums/email.enum';
import { MessageType } from '../../shared/enums/message-type.enum';
import { DefaultStatus } from '../../shared/enums/status.enum';
import { CustomException } from '../../shared/exceptions/custom.exception';
import type { CreateEmailTemplateDto, UpdateEmailTemplateDto } from './dto/email-template.dto';
import type { QueryEmailTemplateDto } from './dto/query-email-template.dto';
import { EmailTemplate } from './entities/email-template.entity';

@Injectable()
export class EmailTemplateService {
  private readonly queryConfig: QueryConfig<EmailTemplate> = {
    alias: 'template',
    searchFields: ['name', 'subject'],
    sortableFields: ['name', 'type', 'category', 'createdAt', 'updatedAt', 'status'],
    defaultSortField: 'createdAt',
    customFilters: <T extends QueryEmailTemplateDto>(qb, query: T) => {
      if (query.type) {
        qb.andWhere('template.type = :type', { type: query.type });
      }
      if (query.category) {
        qb.andWhere('template.category = :category', { category: query.category });
      }
      if (query.status) {
        qb.andWhere('template.status = :status', { status: query.status });
      }
    },
  };

  constructor(
    @InjectRepository(EmailTemplate)
    private readonly emailTemplateRepository: Repository<EmailTemplate>,
    private readonly cacheService: CacheService,
    private readonly queryBuilderService: QueryBuilderService,
  ) {
    this.seedDefaultTemplates();
  }

  async findAll(query: QueryEmailTemplateDto): Promise<PaginatedResult<EmailTemplate>> {
    const cacheKey = `email_templates:${JSON.stringify(query)}`;
    const cached = await this.cacheService.get<PaginatedResult<EmailTemplate>>(cacheKey);

    if (cached) {
      return cached;
    }

    const { limit = 10, offset = 0 } = query;
    const queryBuilder = this.queryBuilderService.buildQuery(
      this.emailTemplateRepository,
      query as any,
      this.queryConfig,
    );

    const result = await this.queryBuilderService.paginate(queryBuilder, offset, limit);
    await this.cacheService.set(cacheKey, result, 300);
    return result;
  }

  async findOne(id: string): Promise<EmailTemplate> {
    const cacheKey = `email_template:${id}`;
    const cached = await this.cacheService.get<EmailTemplate>(cacheKey);
    if (cached) return cached;

    const template = await this.emailTemplateRepository.findOne({
      where: { id, status: DefaultStatus.ACTIVE },
    });

    if (!template) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    await this.cacheService.set(cacheKey, template, 300);
    return template;
  }

  async create(createDto: CreateEmailTemplateDto, createdBy?: string): Promise<EmailTemplate> {
    const template = this.emailTemplateRepository.create(createDto);
    if (createdBy) {
      template.createdBy = createdBy;
      template.updatedBy = createdBy;
    }
    return this.emailTemplateRepository.save(template);
  }

  async update(id: string, updateDto: UpdateEmailTemplateDto, updatedBy?: string): Promise<EmailTemplate> {
    const template = await this.emailTemplateRepository.findOne({ where: { id } });
    if (!template) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    Object.assign(template, updateDto);
    if (updatedBy) {
      template.updatedBy = updatedBy;
    }
    const updatedTemplate = await this.emailTemplateRepository.save(template);
    await this.clearTemplateCache(id);
    return updatedTemplate;
  }

  async delete(id: string): Promise<void> {
    const template = await this.emailTemplateRepository.findOne({ where: { id } });
    if (!template) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    await this.emailTemplateRepository.update(id, { status: DefaultStatus.DELETED });
    await this.clearTemplateCache(id);
  }

  private async seedDefaultTemplates(): Promise<void> {
    const templates = [
      {
        type: EmailTemplateType.STAFF_WELCOME,
        category: EmailTemplateCategory.ONBOARDING,
        name: 'Staff Welcome Email',
        subject: 'Welcome to HelloDriver Team!',
        htmlBody: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2>Welcome to HelloDriver Team!</h2>
            <p>Hello {{staffName}},</p>
            <p>Your staff account has been successfully created. Below are your login credentials:</p>
            <div style="background: #f5f5f5; padding: 20px; margin: 20px 0; border-radius: 5px;">
              <p><strong>User ID:</strong> {{userId}}</p>
              <p><strong>Email:</strong> {{email}}</p>
              <p><strong>Temporary Password:</strong> <span style="color: #d32f2f; font-weight: bold;">{{password}}</span></p>
              <p><strong>Designation:</strong> {{designation}}</p>
            </div>
            <p style="color: #d32f2f;"><strong>Important:</strong> Please change your password after first login for security reasons.</p>
            <p><strong>Login URL:</strong> <a href="{{loginUrl}}">{{loginUrl}}</a></p>
            <p>If you have any questions, please contact your administrator.</p>
            <p>Best regards,<br>HelloDriver Team</p>
          </div>
        `,
        variable1: 'staffName',
        variable2: 'userId',
        variable3: 'email',
      },
      {
        type: EmailTemplateType.WELCOME,
        category: EmailTemplateCategory.ONBOARDING,
        name: 'Welcome Email',
        subject: 'Welcome to HelloDriver!',
        htmlBody: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2>Welcome to HelloDriver!</h2>
            <p>Hello {{name}},</p>
            <p>Welcome to HelloDriver platform. Your account has been successfully created.</p>
            <p>You can now start using our services.</p>
            <p>Best regards,<br>HelloDriver Team</p>
          </div>
        `,
        variable1: 'name',
      },
      {
        type: EmailTemplateType.PASSWORD_RESET,
        category: EmailTemplateCategory.SECURITY,
        name: 'Password Reset',
        subject: 'Reset Your Password',
        htmlBody: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2>Password Reset Request</h2>
            <p>You have requested to reset your password. Use the OTP below:</p>
            <div style="background: #f5f5f5; padding: 20px; text-align: center; font-size: 24px; font-weight: bold; margin: 20px 0;">
              {{otp}}
            </div>
            <p>This OTP will expire in 10 minutes.</p>
            <p>If you didn't request this, please ignore this email.</p>
          </div>
        `,
        variable1: 'otp',
      },
      {
        type: EmailTemplateType.RIDE_COMPLETED,
        category: EmailTemplateCategory.TRANSACTIONAL,
        name: 'Ride Completed',
        subject: 'Your Ride is Complete',
        htmlBody: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2>Ride Completed Successfully</h2>
            <p>Hello {{customerName}},</p>
            <p>Your ride from {{pickupLocation}} to {{dropLocation}} has been completed.</p>
            <p><strong>Ride Details:</strong></p>
            <ul>
              <li>Driver: {{driverName}}</li>
              <li>Vehicle: {{vehicleNumber}}</li>
              <li>Total Amount: {{totalAmount}}</li>
              <li>Distance: {{distance}}</li>
            </ul>
            <p>Thank you for using HelloDriver!</p>
          </div>
        `,
        variable1: 'customerName',
        variable2: 'pickupLocation',
        variable3: 'dropLocation',
      },
      {
        type: EmailTemplateType.PAYMENT_SUCCESSFUL,
        category: EmailTemplateCategory.FINANCIAL,
        name: 'Payment Successful',
        subject: 'Payment Confirmation',
        htmlBody: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2>Payment Confirmation</h2>
            <p>Hello {{customerName}},</p>
            <p>Your payment has been processed successfully.</p>
            <p><strong>Payment Details:</strong></p>
            <ul>
              <li>Amount: {{amount}}</li>
              <li>Transaction ID: {{transactionId}}</li>
              <li>Payment Method: {{paymentMethod}}</li>
              <li>Date: {{paymentDate}}</li>
            </ul>
            <p>Thank you for your payment!</p>
          </div>
        `,
        variable1: 'customerName',
        variable2: 'amount',
        variable3: 'transactionId',
      },
      {
        type: EmailTemplateType.DRIVER_APPROVED,
        category: EmailTemplateCategory.DRIVER,
        name: 'Driver Approved',
        subject: 'Application Approved - Welcome to HelloDriver',
        htmlBody: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2>Congratulations! Your Driver Application is Approved</h2>
            <p>Hello {{driverName}},</p>
            <p>We are pleased to inform you that your driver application has been approved.</p>
            <p><strong>Your User ID:</strong> {{userId}}</p>
            <p>You can now start accepting ride requests on the HelloDriver platform.</p>
            <p><strong>Next Steps:</strong></p>
            <ul>
              <li>Download the HelloDriver Driver app</li>
              <li>Complete your profile setup</li>
              <li>Start earning with HelloDriver</li>
            </ul>
            <p>Welcome to the HelloDriver family!</p>
          </div>
        `,
        variable1: 'driverName',
        variable2: 'userId',
      },
      {
        type: EmailTemplateType.DRIVER_REJECTED,
        category: EmailTemplateCategory.DRIVER,
        name: 'Driver Application Rejected',
        subject: 'Application Status Update',
        htmlBody: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2>Application Status Update</h2>
            <p>Hello {{driverName}},</p>
            <p>Thank you for your interest in becoming a driver with HelloDriver.</p>
            <p>After careful review, we regret to inform you that your application has not been approved at this time.</p>
            <p><strong>Reason:</strong> {{reason}}</p>
            <p>You may reapply after addressing the issues mentioned above.</p>
            <p>Best regards,<br>HelloDriver Team</p>
          </div>
        `,
        variable1: 'driverName',
        variable2: 'reason',
      },
      {
        type: EmailTemplateType.DRIVER_APPLICATION_SUBMITTED,
        category: EmailTemplateCategory.DRIVER,
        name: 'Driver Application Submitted',
        subject: 'Application Received - HelloDriver',
        htmlBody: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2>Application Received</h2>
            <p>Hello {{driverName}},</p>
            <p>Thank you for submitting your driver application to HelloDriver.</p>
            <p>Your application is currently under review. We will notify you once the review is complete.</p>
            <p><strong>Application ID:</strong> {{applicationId}}</p>
            <p>This process typically takes 2-3 business days.</p>
            <p>Best regards,<br>HelloDriver Team</p>
          </div>
        `,
        variable1: 'driverName',
        variable2: 'applicationId',
      },
      {
        type: EmailTemplateType.ACCOUNT_VERIFICATION,
        category: EmailTemplateCategory.SECURITY,
        name: 'Account Verification',
        subject: 'Verify Your Account',
        htmlBody: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2>Verify Your Account</h2>
            <p>Please verify your account using the code below:</p>
            <div style="background: #f5f5f5; padding: 20px; text-align: center; font-size: 24px; font-weight: bold; margin: 20px 0;">
              {{verificationCode}}
            </div>
            <p>This code will expire in 15 minutes.</p>
          </div>
        `,
        variable1: 'verificationCode',
      },
      {
        type: EmailTemplateType.ACCOUNT_SUSPENDED,
        category: EmailTemplateCategory.ACCOUNT,
        name: 'Account Suspended',
        subject: 'Your Account Has Been Suspended',
        htmlBody: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2>Account Suspended</h2>
            <p>Hello {{name}},</p>
            <p>Your HelloDriver account has been suspended.</p>
            <p><strong>Reason:</strong> {{reason}}</p>
            <p>If you believe this was done in error, please contact our support team.</p>
            <p>Best regards,<br>HelloDriver Team</p>
          </div>
        `,
        variable1: 'name',
        variable2: 'reason',
      },
      {
        type: EmailTemplateType.ACCOUNT_ACTIVATED,
        category: EmailTemplateCategory.ACCOUNT,
        name: 'Account Activated',
        subject: 'Your Account Has Been Activated',
        htmlBody: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2>Account Activated</h2>
            <p>Hello {{name}},</p>
            <p>Good news! Your HelloDriver account has been activated.</p>
            <p>You can now log in and use all our services.</p>
            <p>Best regards,<br>HelloDriver Team</p>
          </div>
        `,
        variable1: 'name',
      },
      {
        type: EmailTemplateType.ACCOUNT_DELETED,
        category: EmailTemplateCategory.ACCOUNT,
        name: 'Account Deleted',
        subject: 'Your Account Has Been Deleted',
        htmlBody: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2>Account Deletion Confirmation</h2>
            <p>Hello {{name}},</p>
            <p>Your account has been permanently deleted from HelloDriver platform.</p>
            <p><strong>Deletion Reason:</strong> {{reason}}</p>
            <p><strong>Additional Notes:</strong> {{notes}}</p>
            <p style="color: #d32f2f; font-weight: bold;">Important: You will not be able to create a new account with the same credentials. This action is irreversible.</p>
            <p>If you believe this was done in error, please contact our support team immediately.</p>
            <p>Thank you for being part of HelloDriver.</p>
            <p>Best regards,<br>HelloDriver Team</p>
          </div>
        `,
        variable1: 'name',
        variable2: 'reason',
        variable3: 'notes',
      },
      {
        type: EmailTemplateType.ACCOUNT_DELETION_REQUESTED,
        category: EmailTemplateCategory.ACCOUNT,
        name: 'Account Deletion Requested',
        subject: 'Account Deletion Request Received',
        htmlBody: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2>Account Deletion Request</h2>
            <p>Hello {{name}},</p>
            <p>We have received your request to delete your HelloDriver account.</p>
            <div style="background: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0;">
              <p style="margin: 0; font-weight: bold;">⚠️ Important Information:</p>
              <ul style="margin: 10px 0;">
                <li>Your account will be permanently deleted after <strong>30 days</strong></li>
                <li>Deletion Date: <strong>{{deletionDate}}</strong></li>
                <li>If you log in within 30 days, your account will be automatically recovered</li>
              </ul>
            </div>
            <p><strong>Reason for deletion:</strong> {{reason}}</p>
            <p>If you change your mind, simply log in to your account within the next 30 days to cancel the deletion and restore your account automatically.</p>
            <p>After 30 days, your account and all associated data will be permanently deleted and cannot be recovered.</p>
            <p>Best regards,<br>HelloDriver Team</p>
          </div>
        `,
        variable1: 'name',
        variable2: 'reason',
        variable3: 'deletionDate',
      },
      {
        type: EmailTemplateType.ACCOUNT_RECOVERED,
        category: EmailTemplateCategory.ACCOUNT,
        name: 'Account Recovered',
        subject: 'Welcome Back! Your Account Has Been Recovered',
        htmlBody: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h2>🎉 Welcome Back!</h2>
            <p>Hello {{name}},</p>
            <p>Great news! Your account deletion request has been cancelled and your account has been fully recovered.</p>
            <div style="background: #d4edda; border-left: 4px solid #28a745; padding: 15px; margin: 20px 0;">
              <p style="margin: 0;">✅ Your account is now <strong>active</strong> and you can continue using all HelloDriver services.</p>
            </div>
            <p>All your data, settings, and preferences have been restored.</p>
            <p>We're glad to have you back!</p>
            <p>Best regards,<br>HelloDriver Team</p>
          </div>
        `,
        variable1: 'name',
      },
      {
        type: EmailTemplateType.COMMISSION_INVOICE,
        category: EmailTemplateCategory.FINANCIAL,
        name: 'Commission Invoice',
        subject: 'Commission Invoice - Ride {{rideId}}',
        htmlBody: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background: #4CAF50; color: white; padding: 20px; text-align: center;">
              <h1>Commission Invoice</h1>
            </div>
            <div style="background: #f9f9f9; padding: 20px; margin: 20px 0;">
              <p>Dear {{driverName}},</p>
              <p>This is your commission invoice for accepting ride <strong>{{rideId}}</strong>.</p>
              <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
                <tr style="background: #f2f2f2;">
                  <th style="padding: 12px; text-align: left; border-bottom: 1px solid #ddd;">Description</th>
                  <th style="padding: 12px; text-align: left; border-bottom: 1px solid #ddd;">Amount (₹)</th>
                </tr>
                <tr>
                  <td style="padding: 12px; border-bottom: 1px solid #ddd;">Ride Fare</td>
                  <td style="padding: 12px; border-bottom: 1px solid #ddd;">{{rideFare}}</td>
                </tr>
                <tr>
                  <td style="padding: 12px; border-bottom: 1px solid #ddd;">Commission Deducted</td>
                  <td style="padding: 12px; border-bottom: 1px solid #ddd;">{{commissionAmount}}</td>
                </tr>
                <tr>
                  <td style="padding: 12px; border-bottom: 1px solid #ddd;">Tax on Commission</td>
                  <td style="padding: 12px; border-bottom: 1px solid #ddd;">{{taxAmount}}</td>
                </tr>
                <tr style="font-weight: bold; background: #e8f5e9;">
                  <td style="padding: 12px; border-bottom: 1px solid #ddd;">Total Deduction</td>
                  <td style="padding: 12px; border-bottom: 1px solid #ddd;">{{totalDeduction}}</td>
                </tr>
                <tr style="font-weight: bold;">
                  <td style="padding: 12px;">Remaining Wallet Balance</td>
                  <td style="padding: 12px;">{{walletBalance}}</td>
                </tr>
              </table>
              <p><strong>Invoice Date:</strong> {{date}}</p>
              <p>Thank you for being a valued driver partner!</p>
            </div>
            <div style="text-align: center; color: #666; font-size: 12px; margin-top: 20px;">
              <p>This is an automated email. Please do not reply.</p>
              <p>&copy; 2025 HelloDriver. All rights reserved.</p>
            </div>
          </div>
        `,
        variable1: 'driverName',
        variable2: 'rideId',
        variable3: 'rideFare',
      },
    ];

    for (const templateData of templates) {
      const exists = await this.emailTemplateRepository.findOne({
        where: { type: templateData.type },
      });

      if (!exists) {
        const template = this.emailTemplateRepository.create(templateData);
        await this.emailTemplateRepository.save(template);
      }
    }
  }

  private async clearTemplateCache(templateId?: string): Promise<void> {
    const patterns: string[] = ['email_templates:*'];

    if (templateId) {
      patterns.push(`email_template:${templateId}`);
    }

    for (const pattern of patterns) {
      const keys: string[] = await this.cacheService.getKeys(pattern);
      for (const key of keys) {
        await this.cacheService.del(key);
      }
    }
  }
}

