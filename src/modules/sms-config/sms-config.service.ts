/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SmsConfig } from './entities/sms-config.entity';
import { GlobalParameter } from '../global-parameters/entities/global-parameter.entity';
import { DefaultStatus } from '../../shared/enums/status.enum';
import type { ISmsService } from './interfaces/sms-service.interface';

@Injectable()
export class SmsService implements ISmsService {
  constructor(
    @InjectRepository(SmsConfig)
    private readonly smsConfigRepository: Repository<SmsConfig>,
    @InjectRepository(GlobalParameter)
    private readonly globalParameterRepository: Repository<GlobalParameter>,
  ) {
    this.initializeSmsConfig();
  }

  private async initializeSmsConfig(): Promise<void> {
    const existingConfig = await this.smsConfigRepository.findOne({
      where: { status: DefaultStatus.ACTIVE }
    });

    if (!existingConfig) {
      const config = this.smsConfigRepository.create({
        apiKey: 'yBeMv8f7h06eb14ocF2DLg',
        senderId: 'BUDCEO',
        route: 'Airtel North',
        baseUrl: 'http://axonsms.com/api/mt/SendSMS',
        status: DefaultStatus.ACTIVE,
      });
      await this.smsConfigRepository.save(config);
    }
  }

  async sendOtp(phoneNumber: string, otp: string): Promise<boolean> {
    try {
      const globalParams = await this.globalParameterRepository.findOne({
        where: { status: DefaultStatus.ACTIVE }
      });

      if (!globalParams?.enableSmsService) {
        return false;
      }

      const config = await this.smsConfigRepository.findOne({
        where: { status: DefaultStatus.ACTIVE }
      });

      if (!config) {
        return false;
      }

      const params = new URLSearchParams({
        APIKey: config.apiKey,
        senderid: config.senderId,
        channel: '2',
        DCS: '0',
        flashsms: '0',
        number: phoneNumber,
        text: `Use this OTP ${otp} for registration. - BUDCEO`,
        route: config.route,
      });

      const response = await fetch(`${config.baseUrl}?${params.toString()}`);
      
      if (!response.ok) {
        return false;
      }
      
      return true;
    } catch (error) {
      return false;
    }
  }
}
