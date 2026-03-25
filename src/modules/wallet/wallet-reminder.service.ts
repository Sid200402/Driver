/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable, Logger, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThanOrEqual } from 'typeorm';
import { Cron } from '@nestjs/schedule';
import { Wallet } from './entities/wallet.entity';
import { Account } from '../account/entities/account.entity';
import { NotificationsService } from '../notifications/notifications.service';
import { FirebaseService } from '../../core/services/firebase.service';
import { ISettingsService } from '../settings/interfaces/settings-service.interface';
import { NotificationType, NotificationCategory, NotificationPriority } from '../../shared/enums/notification.enum';
import { UserRoles } from '../../shared/enums/accouts.enum';
import { getRandomFunnyMessage } from '../../shared/utils/funny-messages.util';

@Injectable()
export class WalletReminderService {
  private readonly logger = new Logger(WalletReminderService.name);
  private readonly LOW_BALANCE_THRESHOLD = 50;

  constructor(
    @InjectRepository(Wallet)
    private readonly walletRepo: Repository<Wallet>,
    @InjectRepository(Account)
    private readonly accountRepo: Repository<Account>,
    private readonly notificationsService: NotificationsService,
    private readonly firebaseService: FirebaseService,
    @Inject('ISettingsService')
    private readonly settingsService: ISettingsService,
  ) {}

  // Run at 10:00 AM every day
  @Cron('0 10 * * *')
  async sendMorningReminder() {
    this.logger.log('Sending morning low balance reminders...');
    await this.checkAndNotifyLowBalance();
  }

  // Run at 6:00 PM every day
  @Cron('0 18 * * *')
  async sendEveningReminder() {
    this.logger.log('Sending evening low balance reminders...');
    await this.checkAndNotifyLowBalance();
  }

  private async checkAndNotifyLowBalance() {
    const lowBalanceWallets = await this.walletRepo
      .createQueryBuilder('wallet')
      .leftJoinAndSelect('wallet.account', 'account')
      .where('wallet.balance <= :threshold', { threshold: this.LOW_BALANCE_THRESHOLD })
      .andWhere('account.roles = :role', { role: UserRoles.DRIVER })
      .getMany();

    this.logger.log(`Found ${lowBalanceWallets.length} drivers with low balance`);

    // Get company logo for FCM notifications
    let companyLogoUrl: string | undefined;
    try {
      const settings = await this.settingsService.getSystemSettings();
      companyLogoUrl = settings?.logoLight ?? undefined;
    } catch (error) {
      // Silent error handling for settings
    }

    for (const wallet of lowBalanceWallets) {
      const message = getRandomFunnyMessage(wallet.balance);
      
      // Send in-app notification (database record)
      await this.notificationsService.create({
        title: '💰 Low Wallet Balance Alert!',
        message: message,
        type: NotificationType.IN_APP,
        category: NotificationCategory.WALLET,
        priority: NotificationPriority.HIGH,
        userIds: [wallet.accountId],
        createdBy: 'SYSTEM',
      });

      // Send FCM notification (push notification)
      if (wallet.account?.fcmToken) {
        try {
          await this.firebaseService.sendNotification(
            [wallet.account.fcmToken],
            '💰 Low Wallet Balance Alert!',
            `${message} Current balance: ₹${wallet.balance.toFixed(2)}. Recharge now to keep earning!`,
            {
              type: 'wallet_low_balance_reminder',
              balance: wallet.balance.toString(),
              threshold: this.LOW_BALANCE_THRESHOLD.toString(),
              reminderType: 'scheduled'
            },
            companyLogoUrl
          );
          this.logger.log(`Sent FCM low balance notification to driver ${wallet.accountId}`);
        } catch (error) {
          this.logger.warn(`Failed to send FCM notification to driver ${wallet.accountId}:`, error.message);
        }
      }

      this.logger.log(`Sent low balance notification to driver ${wallet.accountId}`);
    }
  }
}
