/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

export enum EmailTemplateType {
  WELCOME = 'welcome',
  STAFF_WELCOME = 'staff_welcome',
  ACCOUNT_SUSPENDED = 'account_suspended',
  ACCOUNT_ACTIVATED = 'account_activated',
  RIDE_COMPLETED = 'ride_completed',
  RIDE_INVOICE_USER = 'ride_invoice_user',
  RIDE_INVOICE_DRIVER = 'ride_invoice_driver',
  RIDE_CANCELLED_USER = 'ride_cancelled_user',
  RIDE_CANCELLED_DRIVER = 'ride_cancelled_driver',
  PAYMENT_SUCCESSFUL = 'payment_successful',
  DRIVER_APPROVED = 'driver_approved',
  DRIVER_REJECTED = 'driver_rejected',
  DRIVER_APPLICATION_SUBMITTED = 'driver_application_submitted',
  PASSWORD_RESET = 'password_reset',
  ACCOUNT_VERIFICATION = 'account_verification',
  ACCOUNT_DELETED = 'account_deleted',
  ACCOUNT_DELETION_REQUESTED = 'account_deletion_requested',
  ACCOUNT_RECOVERED = 'account_recovered',
  COMMISSION_INVOICE = 'commission_invoice',
  REFUND_NOTIFICATION = 'refund_notification',
}

export enum EmailTemplateCategory {
  ONBOARDING = 'onboarding',
  TRANSACTIONAL = 'transactional',
  FINANCIAL = 'financial',
  DRIVER = 'driver',
  SECURITY = 'security',
  ACCOUNT = 'account',
}

