/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

export enum ApplicationStatus {
  PENDING = 'PENDING',
  SUBMITTED = 'SUBMITTED', 
  UNDER_REVIEW = 'UNDER_REVIEW',
  PARTIALLY_APPROVED = 'PARTIALLY_APPROVED', // Some sections approved, some rejected
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
}

