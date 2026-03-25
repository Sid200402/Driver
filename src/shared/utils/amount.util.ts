/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

/**
 * Utility functions for amount formatting and rounding
 */
export class AmountUtil {
  /**
   * Round amount to 2 decimal places for display
   */
  static round(amount: number | string | null | undefined): string {
    if (amount === null || amount === undefined) return '0.00';
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    return isNaN(num) ? '0.00' : num.toFixed(2);
  }

  /**
   * Format amount for FCM notifications
   */
  static formatForFCM(amount: number | string | null | undefined): string {
    return `₹${this.round(amount)}`;
  }

  /**
   * Format amount for email templates
   */
  static formatForEmail(amount: number | string | null | undefined): string {
    return this.round(amount);
  }

  /**
   * Format amount for database notifications
   */
  static formatForDB(amount: number | string | null | undefined): string {
    return `₹${this.round(amount)}`;
  }
}