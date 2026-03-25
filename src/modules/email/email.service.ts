/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as nodemailer from 'nodemailer';
import type { Transporter } from 'nodemailer';
import { Repository } from 'typeorm';
import { CacheService } from '../../core/services/cache.service';
import { EmailTemplateType } from '../../shared/enums/email.enum';
import { DefaultStatus } from '../../shared/enums/status.enum';
import { EmailConfig } from './entities/email-config.entity';
import { EmailTemplate } from './entities/email-template.entity';
import { GlobalParameter } from '../global-parameters/entities/global-parameter.entity';
import type { EmailOptions, IEmailService } from './interfaces/email-service.interface';

@Injectable()
export class EmailService implements IEmailService {

  private transporter: Transporter;

  constructor(
    private readonly configService: ConfigService,
    @InjectRepository(EmailConfig)
    private readonly emailConfigRepository: Repository<EmailConfig>,
    @InjectRepository(EmailTemplate)
    private readonly emailTemplateRepository: Repository<EmailTemplate>,
    @InjectRepository(GlobalParameter)
    private readonly globalParameterRepository: Repository<GlobalParameter>,
    private readonly cacheService: CacheService,
  ) {}

  private async invalidateCache(): Promise<void> {
    const keys = await this.cacheService.getKeys('email-config*');
    await Promise.all(keys.map(key => this.cacheService.del(key)));
  }

  private async initializeTransporter(): Promise<void> {
    const config = await this.getEmailConfig();
    this.transporter = nodemailer.createTransport({
      host: config.smtpHost,
      port: config.smtpPort,
      secure: config.useSSL,
      auth: {
        user: config.smtpUsername,
        pass: config.smtpPassword,
      },
      tls: {
        rejectUnauthorized: false,
      },
    });
  }

  async sendEmail(options: EmailOptions): Promise<boolean> {
    try {
      console.log('\n=== EMAIL SEND ATTEMPT ===');
      console.log('To:', options.to);
      console.log('Subject:', options.subject);
    
      const globalParams = await this.globalParameterRepository.findOne({
        where: { status: DefaultStatus.ACTIVE }
      });
      
      console.log('Global Params:', globalParams ? { emailNotifications: globalParams.emailNotifications } : 'Not found');
      
      if (globalParams && !globalParams.emailNotifications) {
        console.log('❌ Email notifications DISABLED in global parameters');
        return false; 
      }
      
      if (!this.transporter) {
        console.log('Initializing transporter...');
        await this.initializeTransporter();
      }
      const config = await this.getEmailConfig();
      console.log('Email Config:', { 
        smtpHost: config.smtpHost, 
        smtpPort: config.smtpPort, 
        fromEmail: config.fromEmail,
        useSSL: config.useSSL 
      });
      
      const mailOptions = {
        from: `${config.fromName} <${config.fromEmail}>`,
        to: Array.isArray(options.to) ? options.to.join(', ') : options.to,
        subject: options.subject,
        text: options.text,
        html: options.html,
        attachments: options.attachments,
      };
      
      console.log('Sending email with nodemailer...');
      const result = await this.transporter.sendMail(mailOptions);
      
      console.log('✅ Email sent successfully!');
      console.log('Message ID:', result.messageId);
      console.log('Response:', result.response);
      console.log('=========================\n');
      return true;
    } catch (error) {
      console.error('\n❌ EMAIL SEND ERROR:');
      console.error('Error Message:', error.message);
      console.error('Error Stack:', error.stack);
      console.error('=========================\n');
      return false;
    }
  }

  async sendPasswordResetOTP(email: string, otp: string): Promise<boolean> {
    console.log('\n🔐 PASSWORD RESET OTP REQUEST');
    console.log('Email:', email);
    console.log('OTP:', otp);
    return this.sendTemplateEmail(EmailTemplateType.PASSWORD_RESET, email, { otp });
  }

  async sendLoginOTP(email: string, name: string, otp: string): Promise<boolean> {
    return this.sendTemplateEmail(EmailTemplateType.ACCOUNT_VERIFICATION, email, { name, verificationCode: otp });
  }

  async sendRegistrationOTP(email: string, name: string, otp: string): Promise<boolean> {
    return this.sendTemplateEmail(EmailTemplateType.ACCOUNT_VERIFICATION, email, { name, verificationCode: otp });
  }

  async sendWelcomeEmail(email: string, name: string): Promise<boolean> {
    return this.sendTemplateEmail(EmailTemplateType.WELCOME, email, { name });
  }

  async sendAccountVerificationEmail(email: string, verificationCode: string): Promise<boolean> {
    return this.sendTemplateEmail(EmailTemplateType.ACCOUNT_VERIFICATION, email, { verificationCode });
  }

  async sendAccountDeletionEmail(email: string, name: string, reason: string, notes?: string): Promise<boolean> {
    return this.sendTemplateEmail(EmailTemplateType.ACCOUNT_DELETED, email, { name, reason, notes: notes || 'N/A' });
  }

  async sendTemplateEmail(templateType: string, to: string, variables: Record<string, any>): Promise<boolean> {
    try {
      let template = await this.emailTemplateRepository.findOne({
        where: { type: templateType as EmailTemplateType, status: DefaultStatus.ACTIVE },
      });

      if (!template) {
        // Auto-create missing templates
        template = await this.createDefaultTemplate(templateType as EmailTemplateType);
        
        if (!template) {
          return false;
        }
      }

      let subject = template.subject;
      let htmlBody = template.htmlBody;

      // Replace all variables in the template
      Object.keys(variables).forEach(key => {
        const placeholder = `{{${key}}}`;
        const value = variables[key];
        subject = subject.replace(new RegExp(placeholder.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), value);
        htmlBody = htmlBody.replace(new RegExp(placeholder.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), value);
      });

      return this.sendEmail({
        to,
        subject,
        html: htmlBody,
      });
    } catch (error) {
      return false;
    }
  }

  async sendTestEmail(email: string): Promise<boolean> {
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2>Test Email</h2>
        <p>This is a test email from HelloDriver platform.</p>
        <p>If you received this email, your SMTP configuration is working correctly.</p>
        <p>Sent at: ${new Date().toLocaleString()}</p>
      </div>
    `;

    return this.sendEmail({
      to: email,
      subject: 'Test Email - HelloDriver',
      html,
    });
  }

  async getEmailConfig(): Promise<EmailConfig> {
    const cacheKey = 'email-config:active';
    let config = await this.cacheService.get<EmailConfig>(cacheKey);

    if (!config) {
      config = await this.emailConfigRepository.findOne({
        where: { status: DefaultStatus.ACTIVE },
      });

      if (!config) {
        config = this.emailConfigRepository.create({
          smtpHost: this.configService.get<string>('MAIL_HOST', 'smtp.gmail.com'),
          smtpPort: this.configService.get<number>('MAIL_PORT', 587),
          smtpUsername: this.configService.get<string>('MAIL_USER', ''),
          smtpPassword: this.configService.get<string>('MAIL_PASSWORD', ''),
          fromName: 'HelloDriver',
          fromEmail: this.configService.get<string>('MAIL_FROM', 'noreply@hellodriver.com'),
          useSSL: this.configService.get<boolean>('MAIL_SECURE', false),
        });
        config = await this.emailConfigRepository.save(config);
      }

      await this.cacheService.set(cacheKey, config, 300);
    }

    return config;
  }

  async updateEmailConfig(updateData: any, updatedBy?: string): Promise<EmailConfig> {
    let config = await this.getEmailConfig();
    Object.assign(config, updateData);
    if (updatedBy) {
      config.updatedBy = updatedBy;
    }
    config = await this.emailConfigRepository.save(config);
    await this.invalidateCache();
    await this.initializeTransporter();
    return config;
  }

  private async createDefaultTemplate(templateType: EmailTemplateType): Promise<EmailTemplate | null> {
    try {
      const defaultTemplates = {
        [EmailTemplateType.REFUND_NOTIFICATION]: {
          name: 'Refund Notification',
          subject: '💰 Refund Processed - HelloDriver',
          htmlBody: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; background-color: #f9f9f9;">
              <div style="background-color: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1);">
                <div style="text-align: center; margin-bottom: 30px;">
                  <h1 style="color: #28a745; margin: 0;">💰 Refund Processed</h1>
                </div>
                
                <p style="font-size: 16px; color: #333; margin-bottom: 20px;">Dear {{customerName}},</p>
                
                <p style="font-size: 16px; color: #333; line-height: 1.6;">We have successfully processed your refund. Here are the details:</p>
                
                <div style="background-color: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
                  <table style="width: 100%; border-collapse: collapse;">
                    <tr>
                      <td style="padding: 8px 0; font-weight: bold; color: #555;">Refund Amount:</td>
                      <td style="padding: 8px 0; color: #28a745; font-weight: bold; font-size: 18px;">₹{{refundAmount}}</td>
                    </tr>
                    <tr>
                      <td style="padding: 8px 0; font-weight: bold; color: #555;">New Wallet Balance:</td>
                      <td style="padding: 8px 0; color: #333; font-weight: bold;">₹{{newBalance}}</td>
                    </tr>
                    <tr>
                      <td style="padding: 8px 0; font-weight: bold; color: #555;">Refund Reason:</td>
                      <td style="padding: 8px 0; color: #333;">{{refundReason}}</td>
                    </tr>
                    <tr>
                      <td style="padding: 8px 0; font-weight: bold; color: #555;">Reference ID:</td>
                      <td style="padding: 8px 0; color: #666; font-family: monospace;">{{referenceId}}</td>
                    </tr>
                    <tr>
                      <td style="padding: 8px 0; font-weight: bold; color: #555;">Refund Date:</td>
                      <td style="padding: 8px 0; color: #333;">{{refundDate}}</td>
                    </tr>
                  </table>
                </div>
                
                <p style="font-size: 16px; color: #333; line-height: 1.6;">The refund has been credited to your wallet and is available for immediate use.</p>
                
                <div style="text-align: center; margin: 30px 0;">
                  <p style="font-size: 14px; color: #666;">Thank you for using HelloDriver!</p>
                </div>
                
                <hr style="border: none; border-top: 1px solid #eee; margin: 30px 0;">
                
                <div style="text-align: center; font-size: 12px; color: #999;">
                  <p>This is an automated email. Please do not reply to this message.</p>
                  <p>© 2025 HelloDriver. All rights reserved.</p>
                </div>
              </div>
            </div>
          `
        },
        [EmailTemplateType.PAYMENT_SUCCESSFUL]: {
          name: 'Payment Successful',
          subject: '✅ Payment Successful - HelloDriver',
          htmlBody: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
              <h2 style="color: #28a745;">✅ Payment Successful</h2>
              <p>Dear {{customerName}},</p>
              <p>Your payment of <strong>₹{{amount}}</strong> has been processed successfully.</p>
              <p><strong>Transaction ID:</strong> {{transactionId}}</p>
              <p><strong>Payment Method:</strong> {{paymentMethod}}</p>
              <p><strong>Date:</strong> {{paymentDate}}</p>
              <p>Thank you for using HelloDriver!</p>
            </div>
          `
        },
        [EmailTemplateType.COMMISSION_INVOICE]: {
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
          `
        }
      };
      
      const templateData = defaultTemplates[templateType];
      if (!templateData) {
        return null;
      }
      
      const template = this.emailTemplateRepository.create({
        type: templateType,
        name: templateData.name,
        subject: templateData.subject,
        htmlBody: templateData.htmlBody,
        status: DefaultStatus.ACTIVE
        // No createdBy field - let the entity handle the default
      });
      
      const savedTemplate = await this.emailTemplateRepository.save(template);
      return savedTemplate;
    } catch (error) {
      return null;
    }
  }
}


