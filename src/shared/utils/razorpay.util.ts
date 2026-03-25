/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import Razorpay from 'razorpay';
import * as crypto from 'crypto';

export class RazorpayUtil {
  static createInstance(keyId: string, keySecret: string): Razorpay {
    return new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });
  }

  static verifySignature(orderId: string, paymentId: string, signature: string, secret: string): boolean {
    const generatedSignature = crypto
      .createHmac('sha256', secret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');
    return generatedSignature === signature;
  }

  static verifyWebhookSignature(body: string, signature: string, secret: string): boolean {
    const generatedSignature = crypto
      .createHmac('sha256', secret)
      .update(body)
      .digest('hex');
    return generatedSignature === signature;
  }
}
