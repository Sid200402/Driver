/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

export interface EmailOptions {
  to: string | string[];
  subject: string;
  text?: string;
  html?: string;
  attachments?: Array<{
    filename: string;
    content: Buffer | string;
    contentType?: string;
  }>;
}

export abstract class IEmailService {
  abstract sendEmail(options: EmailOptions): Promise<boolean>;
  abstract sendPasswordResetOTP(email: string, otp: string): Promise<boolean>;
  abstract sendLoginOTP(email: string, name: string, otp: string): Promise<boolean>;
  abstract sendRegistrationOTP(email: string, name: string, otp: string): Promise<boolean>;
  abstract sendWelcomeEmail(email: string, name: string): Promise<boolean>;
  abstract sendAccountVerificationEmail(email: string, verificationCode: string): Promise<boolean>;
  abstract sendTemplateEmail(templateType: string, to: string, variables: Record<string, any>): Promise<boolean>;
  abstract sendTestEmail(email: string): Promise<boolean>;
  abstract getEmailConfig(): Promise<any>;
  abstract updateEmailConfig(config: any, updatedBy?: string): Promise<any>;
}

