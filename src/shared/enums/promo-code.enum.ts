/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

export enum DiscountType {
  PERCENTAGE = 'PERCENTAGE',
  FIXED = 'FIXED',
}

export enum PromoCodeStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
  EXPIRED = 'EXPIRED',
}

export enum RedemptionStatus {
  APPLIED = 'APPLIED',
  FAILED = 'FAILED',
  REFUNDED = 'REFUNDED',
}

export enum UserSegmentType {
  NEW_USER = 'NEW_USER',
  FREQUENT_RIDER = 'FREQUENT_RIDER', 
  PREMIUM_USER = 'PREMIUM_USER',
  CORPORATE_USER = 'CORPORATE_USER',
}