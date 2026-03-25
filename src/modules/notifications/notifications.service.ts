/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PaginatedResult } from '../../core/interfaces/paginated-result.interface';
import { CacheService } from '../../core/services/cache.service';
import { FirebaseService } from '../../core/services/firebase.service';
import { NotificationQueueService } from '../../core/services/notification-queue.service';
import {
  QueryBuilderService,
  QueryConfig,
} from '../../core/services/query-builder.service';
import { MESSAGE_CODES } from '../../shared/constants/message-codes';
import { MessageType } from '../../shared/enums/message-type.enum';
import { NotificationStatus, NotificationType, NotificationCategory, NotificationPriority } from '../../shared/enums/notification.enum';
import { CustomException } from '../../shared/exceptions/custom.exception';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { QueryNotificationDto } from './dto/query-notification.dto';
import { UpdateNotificationDto } from './dto/update-notification.dto';
import { Notification } from './entities/notification.entity';
import { GlobalParameter } from '../global-parameters/entities/global-parameter.entity';
import { Account } from '../account/entities/account.entity';
import { DefaultStatus } from '../../shared/enums/status.enum';
import { UserRoles } from '../../shared/enums/accouts.enum';
import { INotificationsService } from './interfaces/notifications-service.interface';
import { NotificationGateway } from '../websocket/notification.gateway';

@Injectable()
export class NotificationsService implements INotificationsService {
  private readonly logger = new Logger(NotificationsService.name);
  private readonly queryConfig: QueryConfig<Notification> = {
    alias: 'notification',
    searchFields: ['title', 'message', 'body'],
    sortableFields: [
      'title',
      'type',
      'priority',
      'status',
      'scheduledAt',
      'createdAt',
      'updatedAt',
    ],
    defaultSortField: 'createdAt',
    customFilters: (qb, query: QueryNotificationDto) => {
      if (query.type) {
        qb.andWhere('notification.type = :type', { type: query.type });
      }
      if (query.category) {
        qb.andWhere('notification.category = :category', {
          category: query.category,
        });
      }
      if (query.priority) {
        qb.andWhere('notification.priority = :priority', {
          priority: query.priority,
        });
      }
      if (query.status) {
        qb.andWhere('notification.status = :status', { status: query.status });
      }
      if (query.deviceType) {
        qb.andWhere('notification.deviceType = :deviceType', {
          deviceType: query.deviceType,
        });
      }
      if (query.isRead !== undefined && query.userId) {
        if (query.isRead) {
          qb.andWhere('notification."readByUsers"::jsonb @> :userId::jsonb', {
            userId: JSON.stringify([query.userId]),
          });
        } else {
          qb.andWhere(
            '(NOT notification."readByUsers"::jsonb @> :userId::jsonb OR notification."readByUsers" IS NULL)',
            { userId: JSON.stringify([query.userId]) },
          );
        }
      }
      if (query.userId) {
        qb.andWhere('notification."userIds"::jsonb @> :userId::jsonb', {
          userId: JSON.stringify([query.userId]),
        });
      }
      if (query.isBroadcast !== undefined) {
        qb.andWhere('notification.isBroadcast = :isBroadcast', {
          isBroadcast: query.isBroadcast,
        });
      }
      if (query.createdBy) {
        qb.andWhere('notification.createdBy = :createdBy', {
          createdBy: query.createdBy,
        });
      }
      if (query.fromDate) {
        qb.andWhere('notification.createdAt >= :fromDate', {
          fromDate: new Date(query.fromDate),
        });
      }
      if (query.toDate) {
        qb.andWhere('notification.createdAt <= :toDate', {
          toDate: new Date(query.toDate),
        });
      }
    },
  };

  constructor(
    @InjectRepository(Notification)
    private readonly notificationRepository: Repository<Notification>,
    @InjectRepository(GlobalParameter)
    private readonly globalParameterRepository: Repository<GlobalParameter>,
    @InjectRepository(Account)
    private readonly accountRepository: Repository<Account>,
    private readonly cacheService: CacheService,
    private readonly queryBuilderService: QueryBuilderService,
    private readonly firebaseService: FirebaseService,
    private readonly notificationQueueService: NotificationQueueService,
    private readonly notificationGateway: NotificationGateway,
  ) { }

  async create(
    createNotificationDto: CreateNotificationDto,
  ): Promise<Notification> {
    try {
      const notification = this.notificationRepository.create(
        createNotificationDto,
      );

      if (notification.scheduleType !== 'ONCE' && notification.scheduledAt) {
        notification.nextScheduledAt = new Date(notification.scheduledAt);
      }

      const savedNotification =
        await this.notificationRepository.save(notification);

      if (savedNotification.userIds && savedNotification.userIds.length > 0) {
        this.sendWebSocketNotification(savedNotification);
      }

      if (savedNotification.scheduledAt) {
        await this.notificationQueueService.scheduleNotification(
          savedNotification.id,
          savedNotification.scheduledAt,
        );
      } else {
        await this.notificationQueueService.addNotificationJob(
          savedNotification.id,
        );
      }

      await this.clearNotificationCache();
      return savedNotification;
    } catch (error) {
      this.logger.error(`Failed to create notification: ${error.message}`);
      
      try {
        const minimalNotification = this.notificationRepository.create({
          title: createNotificationDto.title,
          message: createNotificationDto.message,
          type: createNotificationDto.type,
          category: createNotificationDto.category,
          priority: createNotificationDto.priority || NotificationPriority.NORMAL,
          userIds: createNotificationDto.userIds,
          createdBy: createNotificationDto.createdBy ?? undefined,
        } as Notification);
        const savedMinimal = await this.notificationRepository.save(minimalNotification);
        this.logger.warn(`Created minimal notification as fallback: ${savedMinimal.id}`);
        return savedMinimal;
      } catch (fallbackError) {
        this.logger.error(`Fallback notification creation also failed: ${fallbackError.message}`);
        throw error; // Throw original error
      }
    }
  }

  async findAll(
    query: QueryNotificationDto,
  ): Promise<PaginatedResult<Notification>> {
    try {
      const cacheKey = `notification:${JSON.stringify(query)}`;
      const cached =
        await this.cacheService.get<PaginatedResult<Notification>>(cacheKey);

      if (cached) {
        return cached;
      }

      const { limit = 10, offset = 0 } = query;
      const queryBuilder = this.notificationRepository
        .createQueryBuilder('notification')
        .leftJoin('accounts', 'account', 'account.id = notification.createdBy')
        .leftJoin('staff_details', 'staffDetail', 'staffDetail.accountId = account.id')
        .select([
          'notification.id',
          'notification.title',
          'notification.message',
          'notification.body',
          'notification.type',
          'notification.category',
          'notification.priority',
          'notification.status',
          'notification.scheduledAt',
          'notification.createdAt',
          'notification.updatedAt',
          'notification.createdBy'
        ])
        .addSelect([
          'account.id',
          'account.email',
          'account.roles',
          'staffDetail.firstName',
          'staffDetail.lastName'
        ]);

      // CRITICAL: Filter by userId if provided
      if (query.userId) {
        queryBuilder.andWhere('notification."userIds"::jsonb @> :userId::jsonb', {
          userId: JSON.stringify([query.userId]),
        });
      }

      // Apply other filters
      if (query.type) {
        queryBuilder.andWhere('notification.type = :type', { type: query.type });
      }
      if (query.category) {
        queryBuilder.andWhere('notification.category = :category', {
          category: query.category,
        });
      }
      if (query.priority) {
        queryBuilder.andWhere('notification.priority = :priority', {
          priority: query.priority,
        });
      }
      if (query.status) {
        queryBuilder.andWhere('notification.status = :status', { status: query.status });
      }
      if (query.search) {
        queryBuilder.andWhere('(notification.title LIKE :search OR notification.message LIKE :search OR notification.body LIKE :search)', {
          search: `%${query.search}%`
        });
      }

      // Apply isBroadcast filter
      if (query.isBroadcast !== undefined) {
        queryBuilder.andWhere('notification.isBroadcast = :isBroadcast', {
          isBroadcast: query.isBroadcast,
        });
      }

      // Apply createdBy filter
      if (query.createdBy) {
        queryBuilder.andWhere('notification.createdBy = :createdBy', {
          createdBy: query.createdBy,
        });
      }

      // Apply date range filters
      if (query.fromDate) {
        queryBuilder.andWhere('notification.createdAt >= :fromDate', {
          fromDate: new Date(query.fromDate),
        });
      }
      if (query.toDate) {
        queryBuilder.andWhere('notification.createdAt <= :toDate', {
          toDate: new Date(query.toDate),
        });
      }

      // Apply isRead filter
      if (query.isRead !== undefined && query.userId) {
        if (query.isRead) {
          queryBuilder.andWhere('notification."readByUsers"::jsonb @> :userId::jsonb', {
            userId: JSON.stringify([query.userId]),
          });
        } else {
          queryBuilder.andWhere(
            '(NOT notification."readByUsers"::jsonb @> :userId::jsonb OR notification."readByUsers" IS NULL)',
            { userId: JSON.stringify([query.userId]) },
          );
        }
      }

      // Get total count first
      const total = await queryBuilder.getCount();

      // Get the actual data with proper ordering and pagination
      const result = await queryBuilder
        .orderBy('notification.createdAt', 'DESC')
        .take(limit)
        .skip(offset)
        .getRawAndEntities();

      // Map sender details from raw results
      const enrichedData = result.entities.map((notification, index) => {
        const raw = result.raw[index];
        const firstName = raw?.staffDetail_firstName || '';
        const lastName = raw?.staffDetail_lastName || '';
        
        return {
          ...notification,
          sender: raw?.account_id ? {
            id: raw.account_id,
            name: `${firstName} ${lastName}`.trim() || 'Unknown',
            email: raw.account_email || '',
            role: raw.account_roles || ''
          } : undefined
        };
      });

      const finalResult = { data: enrichedData, total };
      await this.cacheService.set(cacheKey, finalResult, 300);
      return finalResult;
    } catch (error) {
      this.logger.error(`Error in findAll: ${error.message}`, error.stack);
      
      // Fallback to simple query without joins if complex query fails
      try {
        this.logger.warn('Attempting fallback query without joins');
        const { limit = 10, offset = 0 } = query;
        
        let simpleQuery = this.notificationRepository.createQueryBuilder('notification');
        
        // Apply basic filters
        if (query.userId) {
          simpleQuery.andWhere('notification."userIds"::jsonb @> :userId::jsonb', {
            userId: JSON.stringify([query.userId]),
          });
        }
        if (query.type) {
          simpleQuery.andWhere('notification.type = :type', { type: query.type });
        }
        if (query.category) {
          simpleQuery.andWhere('notification.category = :category', { category: query.category });
        }
        if (query.status) {
          simpleQuery.andWhere('notification.status = :status', { status: query.status });
        }
        
        const total = await simpleQuery.getCount();
        const notifications = await simpleQuery
          .orderBy('notification.createdAt', 'DESC')
          .take(limit)
          .skip(offset)
          .getMany();
        
        return { data: notifications, total };
      } catch (fallbackError) {
        this.logger.error(`Fallback query also failed: ${fallbackError.message}`);
        throw error; // Throw original error
      }
    }
  }

  async findOne(id: string, userId?: string): Promise<Notification> {
    const cacheKey = `notification:${id}`;
    const cached = await this.cacheService.get<Notification>(cacheKey);
    if (cached) {
      return cached;
    }

    const notification = await this.notificationRepository.findOne({
      where: { id },
    });
    if (!notification) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    if (userId && notification.userIds?.includes(userId)) {
      if (!notification.readByUsers) notification.readByUsers = [];
      if (!notification.readTimestamps) notification.readTimestamps = {};
      
      if (!notification.readByUsers.includes(userId)) {
        notification.readByUsers.push(userId);
        notification.readTimestamps[userId] = new Date();
        notification.status = NotificationStatus.READ;
        await this.notificationRepository.save(notification);
      }
    }

    await this.cacheService.set(cacheKey, notification, 300);
    return notification;
  }

  async findByUser(
    userId: string,
    query: QueryNotificationDto,
  ): Promise<PaginatedResult<Notification>> {
    query.userId = userId;
    return this.findAll(query);
  }

  async markAsRead(id: string, userId: string): Promise<Notification> {
    console.log('=== Service markAsRead Debug ===');
    console.log('Notification ID:', id);
    console.log('User ID:', userId);
    
    const notification = await this.notificationRepository.findOne({
      where: { id },
    });
    
    console.log('Found notification:', notification ? 'YES' : 'NO');
    if (notification) {
      console.log('Notification userIds:', notification.userIds);
      console.log('Notification readByUsers:', notification.readByUsers);
      console.log('User is in userIds:', notification.userIds?.includes(userId));
      console.log('User already read:', notification.readByUsers?.includes(userId));
    }
    
    if (!notification) {
      console.log('Notification not found, throwing error');
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    if (!notification.readByUsers) notification.readByUsers = [];
    if (!notification.readTimestamps) notification.readTimestamps = {};

    if (!notification.readByUsers.includes(userId)) {
      console.log('Adding user to readByUsers');
      notification.readByUsers.push(userId);
      notification.readTimestamps[userId] = new Date();
      notification.status = NotificationStatus.READ;
    } else {
      console.log('User already marked as read');
    }

    const updatedNotification = await this.notificationRepository.save(notification);
    console.log('Notification updated successfully');
    await this.clearNotificationCache(id);
    return updatedNotification;
  }

  async markAllAsRead(userId: string): Promise<void> {
    const notifications = await this.notificationRepository.find();
    
    const unreadNotifications = notifications.filter(n => 
      n.userIds?.includes(userId) && !n.readByUsers?.includes(userId)
    );

    const timestamp = new Date();
    for (const notification of unreadNotifications) {
      if (!notification.readByUsers) notification.readByUsers = [];
      if (!notification.readTimestamps) notification.readTimestamps = {};
      notification.readByUsers.push(userId);
      notification.readTimestamps[userId] = timestamp;
      notification.status = NotificationStatus.READ;
    }

    if (unreadNotifications.length > 0) {
      await this.notificationRepository.save(unreadNotifications);
    }

    await this.clearNotificationCache();
  }

  async sendNotification(id: string): Promise<Notification> {
    const notification = await this.notificationRepository.findOne({
      where: { id },
    });
    if (!notification) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    // Check global parameters for notification settings
    const globalParams = await this.globalParameterRepository.findOne({
      where: { status: DefaultStatus.ACTIVE }
    });

    // Send Firebase notification if push notifications are enabled
    if (this.firebaseService.isFirebaseEnabled() && globalParams?.pushNotifications) {
      await this.sendFirebaseNotification(notification);
    }

    notification.status = NotificationStatus.SENT;
    const updatedNotification =
      await this.notificationRepository.save(notification);
    await this.clearNotificationCache(id);
    return updatedNotification;
  }

  async updateStatus(
    id: string,
    status: NotificationStatus,
    updatedBy: string,
  ): Promise<Notification> {
    const notification = await this.notificationRepository.findOne({
      where: { id },
    });
    if (!notification) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    notification.status = status;
    notification.updatedBy = updatedBy;
    const updatedNotification =
      await this.notificationRepository.save(notification);
    await this.clearNotificationCache(id);
    return updatedNotification;
  }

  async update(
    id: string,
    updateNotificationDto: UpdateNotificationDto,
  ): Promise<Notification> {
    const notification = await this.notificationRepository.findOne({
      where: { id },
    });
    if (!notification) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    Object.assign(notification, updateNotificationDto);
    const updatedNotification =
      await this.notificationRepository.save(notification);
    await this.clearNotificationCache(id);
    return updatedNotification;
  }

  async remove(id: string): Promise<void> {
    const notification = await this.notificationRepository.findOne({
      where: { id },
    });
    if (!notification) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND,
      );
    }

    await this.notificationRepository.remove(notification);
    await this.clearNotificationCache(id);
  }

  private async sendFirebaseNotification(
    notification: Notification,
  ): Promise<void> {
    try {
      if (
        !notification.deviceTokens ||
        notification.deviceTokens.length === 0
      ) {
        this.logger.warn(
          `No device tokens found for notification ${notification.id}`,
        );
        return;
      }

      const customData: Record<string, string> = {};
      if (notification.customData) {
        Object.keys(notification.customData).forEach(key => {
          customData[key] = String(notification.customData[key]);
        });
      }

      // Add notification metadata
      customData.notificationId = notification.id;
      customData.type = notification.type;
      customData.category = notification.category;

      if (notification.actionData) {
        customData.actionData = JSON.stringify(notification.actionData);
      }

      const result = await this.firebaseService.sendNotification(
        notification.deviceTokens,
        notification.title,
        notification.message || notification.body,
        customData,
        notification.imageUrl,
        notification.actionUrl,
        notification.scheduledAt,
      );

      this.logger.log(
        `Firebase notification sent for ${notification.id}: ${result.success} success, ${result.failure} failure`,
      );

      // Update notification status based on Firebase result
      if (result.success > 0) {
        notification.status = NotificationStatus.DELIVERED;
      } else if (result.failure > 0) {
        notification.status = NotificationStatus.FAILED;
      }

      await this.notificationRepository.save(notification);
    } catch (error) {
      this.logger.error(
        `Failed to send Firebase notification for ${notification.id}:`,
        error,
      );
      notification.status = NotificationStatus.FAILED;
      await this.notificationRepository.save(notification);
    }
  }

  async processScheduledNotifications(): Promise<void> {
    const now = new Date();

    // Process one-time scheduled notifications
    const oneTimeNotifications = await this.notificationRepository
      .createQueryBuilder('notification')
      .where('notification.scheduledAt <= :now', { now })
      .andWhere('notification.scheduleType = :type', { type: 'ONCE' })
      .andWhere('notification.status = :status', {
        status: NotificationStatus.PENDING,
      })
      .getMany();

    // Process recurring notifications
    const recurringNotifications = await this.notificationRepository
      .createQueryBuilder('notification')
      .where('notification.nextScheduledAt <= :now', { now })
      .andWhere('notification.scheduleType != :type', { type: 'ONCE' })
      .andWhere('notification.isActive = :active', { active: true })
      .getMany();

    // Send one-time notifications
    for (const notification of oneTimeNotifications) {
      await this.sendFirebaseNotification(notification);
      notification.status = NotificationStatus.SENT;
      await this.notificationRepository.save(notification);
    }

    // Send recurring notifications and calculate next schedule
    for (const notification of recurringNotifications) {
      await this.sendFirebaseNotification(notification);
      notification.lastSentAt = now;
      const nextSchedule = this.calculateNextSchedule(
        notification.scheduleType,
        now,
      );
      if (nextSchedule) {
        notification.nextScheduledAt = nextSchedule;
      }
      await this.notificationRepository.save(notification);
    }

    const totalProcessed =
      oneTimeNotifications.length + recurringNotifications.length;
    if (totalProcessed > 0) {
      this.logger.log(`Processed ${totalProcessed} scheduled notifications`);
      await this.clearNotificationCache();
    }
  }

  private calculateNextSchedule(
    scheduleType: string,
    currentTime: Date,
  ): Date | null {
    const next = new Date(currentTime);

    switch (scheduleType) {
      case 'HOURLY':
        next.setHours(next.getHours() + 1);
        break;
      case 'DAILY':
        next.setDate(next.getDate() + 1);
        break;
      case 'WEEKLY':
        next.setDate(next.getDate() + 7);
        break;
      case 'MONTHLY':
        next.setMonth(next.getMonth() + 1);
        break;
      default:
        return null;
    }

    return next;
  }

  private async clearNotificationCache(notificationId?: string): Promise<void> {
    const patterns: string[] = ['notification:list:*'];

    if (notificationId) {
      patterns.push(`notification:${notificationId}`);
    }

    for (const pattern of patterns) {
      const keys: string[] = await this.cacheService.getKeys(pattern);
      for (const key of keys) {
        await this.cacheService.del(key);
      }
    }
  }

  private sendWebSocketNotification(notification: Notification): void {
    if (!notification.userIds || notification.userIds.length === 0) {
      return;
    }

    // Only send to users who are currently connected
    notification.userIds.forEach(userId => {
      const socketId = this.notificationGateway['connectedUsers'].get(userId);
      if (socketId) {
        // User is online, send notification
        this.notificationGateway.sendNotificationToUser(userId, {
          id: notification.id,
          title: notification.title,
          message: notification.message || notification.body,
          type: notification.type,
          category: notification.category,
          priority: notification.priority,
          imageUrl: notification.imageUrl,
          actionUrl: notification.actionUrl,
          customData: notification.customData,
          createdAt: notification.createdAt,
        });
      }
    });
  }

  async broadcastToDrivers(dto: any, createdBy: string): Promise<number> {
    const drivers = await this.accountRepository.find({
      where: { roles: UserRoles.DRIVER },
      select: ['id', 'fcmToken'],
    });

    const driverIds = drivers.map(d => d.id);
    const deviceTokens = drivers.map(d => d.fcmToken).filter(t => t);

    this.logger.log(`Found ${drivers.length} drivers, ${deviceTokens.length} with FCM tokens`);

    // Create notification in database
    const notification = await this.create({
      title: dto.title,
      message: dto.message,
      type: NotificationType.PUSH,
      category: dto.category || NotificationCategory.PROMOTIONAL,
      priority: dto.priority || NotificationPriority.NORMAL,
      userIds: driverIds,
      deviceTokens: deviceTokens,
      imageUrl: dto.imageUrl,
      isBroadcast: true,
      createdBy,
    });

    // Send FCM notification immediately for broadcasts
    if (deviceTokens.length > 0 && this.firebaseService.isFirebaseEnabled()) {
      try {
        const customData: Record<string, string> = {
          notificationId: notification.id,
          type: notification.type,
          category: notification.category,
        };

        if (dto.customData) {
          Object.keys(dto.customData).forEach(key => {
            customData[key] = String(dto.customData[key]);
          });
        }

        const result = await this.firebaseService.sendNotification(
          deviceTokens,
          dto.title,
          dto.message,
          customData,
          dto.imageUrl,
          dto.actionUrl
        );

        this.logger.log(`FCM broadcast result: ${result.success} success, ${result.failure} failure`);

        // Update notification status based on FCM result
        if (result.success > 0) {
          notification.status = NotificationStatus.DELIVERED;
          await this.notificationRepository.save(notification);
        }
      } catch (error) {
        this.logger.error('Failed to send FCM broadcast:', error);
      }
    } else {
      this.logger.warn(`FCM not sent: ${deviceTokens.length} tokens, Firebase enabled: ${this.firebaseService.isFirebaseEnabled()}`);
    }

    this.logger.log(`Broadcast sent to ${driverIds.length} drivers`);
    return driverIds.length;
  }

  async broadcastToUsers(dto: any, createdBy: string): Promise<number> {
    const users = await this.accountRepository.find({
      where: { roles: UserRoles.USER },
      select: ['id', 'fcmToken'],
    });

    const userIds = users.map(u => u.id);
    const deviceTokens = users.map(u => u.fcmToken).filter(t => t);

    this.logger.log(`Found ${users.length} users, ${deviceTokens.length} with FCM tokens`);

    // Create notification in database
    const notification = await this.create({
      title: dto.title,
      message: dto.message,
      type: NotificationType.PUSH,
      category: dto.category || NotificationCategory.PROMOTIONAL,
      priority: dto.priority || NotificationPriority.NORMAL,
      userIds: userIds,
      deviceTokens: deviceTokens,
      imageUrl: dto.imageUrl,
      isBroadcast: true,
      createdBy,
    });

    // Send FCM notification immediately for broadcasts
    if (deviceTokens.length > 0 && this.firebaseService.isFirebaseEnabled()) {
      try {
        const customData: Record<string, string> = {
          notificationId: notification.id,
          type: notification.type,
          category: notification.category,
        };

        if (dto.customData) {
          Object.keys(dto.customData).forEach(key => {
            customData[key] = String(dto.customData[key]);
          });
        }

        const result = await this.firebaseService.sendNotification(
          deviceTokens,
          dto.title,
          dto.message,
          customData,
          dto.imageUrl,
          dto.actionUrl
        );

        this.logger.log(`FCM broadcast result: ${result.success} success, ${result.failure} failure`);

        // Update notification status based on FCM result
        if (result.success > 0) {
          notification.status = NotificationStatus.DELIVERED;
          await this.notificationRepository.save(notification);
        }
      } catch (error) {
        this.logger.error('Failed to send FCM broadcast:', error);
      }
    } else {
      this.logger.warn(`FCM not sent: ${deviceTokens.length} tokens, Firebase enabled: ${this.firebaseService.isFirebaseEnabled()}`);
    }

    this.logger.log(`Broadcast sent to ${userIds.length} users`);
    return userIds.length;
  }

  async broadcast(dto: any, createdBy: string): Promise<number> {
    let targetUserIds: string[];
    let deviceTokens: string[];

    // If specific userIds provided, use them
    if (dto.userIds && dto.userIds.length > 0) {
      const accounts = await this.accountRepository.find({
        where: dto.userIds.map(id => ({ id })),
        select: ['id', 'fcmToken'],
      });
      targetUserIds = accounts.map(a => a.id);
      deviceTokens = accounts.map(a => a.fcmToken).filter(t => t);
      this.logger.log(`Sending to ${targetUserIds.length} specific users, ${deviceTokens.length} with FCM tokens`);
    }
    // Otherwise, send to all users of targetRole
    else if (dto.targetRole) {
      const accounts = await this.accountRepository.find({
        where: { roles: dto.targetRole },
        select: ['id', 'fcmToken'],
      });
      targetUserIds = accounts.map(a => a.id);
      deviceTokens = accounts.map(a => a.fcmToken).filter(t => t);
      this.logger.log(`Sending to all ${dto.targetRole}s: ${targetUserIds.length}, ${deviceTokens.length} with FCM tokens`);
    }
    // Default: send to all users
    else {
      const accounts = await this.accountRepository.find({
        select: ['id', 'fcmToken'],
      });
      targetUserIds = accounts.map(a => a.id);
      deviceTokens = accounts.map(a => a.fcmToken).filter(t => t);
      this.logger.log(`Sending to all accounts: ${targetUserIds.length}, ${deviceTokens.length} with FCM tokens`);
    }

    // Create notification in database
    const notification = await this.create({
      title: dto.title,
      message: dto.message,
      type: NotificationType.PUSH,
      category: dto.category || NotificationCategory.PROMOTIONAL,
      priority: dto.priority || NotificationPriority.NORMAL,
      userIds: targetUserIds,
      deviceTokens: deviceTokens,
      imageUrl: dto.imageUrl,
      isBroadcast: true,
      createdBy,
    });

    // Send FCM notification immediately for broadcasts
    if (deviceTokens.length > 0 && this.firebaseService.isFirebaseEnabled()) {
      try {
        const customData: Record<string, string> = {
          notificationId: notification.id,
          type: notification.type,
          category: notification.category,
        };

        if (dto.customData) {
          Object.keys(dto.customData).forEach(key => {
            customData[key] = String(dto.customData[key]);
          });
        }

        const result = await this.firebaseService.sendNotification(
          deviceTokens,
          dto.title,
          dto.message,
          customData,
          dto.imageUrl,
          dto.actionUrl
        );

        this.logger.log(`FCM broadcast result: ${result.success} success, ${result.failure} failure`);

        // Update notification status based on FCM result
        if (result.success > 0) {
          notification.status = NotificationStatus.DELIVERED;
          await this.notificationRepository.save(notification);
        }
      } catch (error) {
        this.logger.error('Failed to send FCM broadcast:', error);
      }
    } else {
      this.logger.warn(`FCM not sent: ${deviceTokens.length} tokens, Firebase enabled: ${this.firebaseService.isFirebaseEnabled()}`);
    }

    return targetUserIds.length;
  }

  // Debug method to check FCM configuration
  async checkFcmStatus(): Promise<{
    firebaseEnabled: boolean;
    pushNotificationsEnabled: boolean;
    driversWithTokens: number;
    totalDrivers: number;
  }> {
    const globalParams = await this.globalParameterRepository.findOne({
      where: { status: DefaultStatus.ACTIVE }
    });

    const drivers = await this.accountRepository.find({
      where: { roles: UserRoles.DRIVER },
      select: ['id', 'fcmToken'],
    });

    const driversWithTokens = drivers.filter(d => d.fcmToken).length;

    return {
      firebaseEnabled: this.firebaseService.isFirebaseEnabled(),
      pushNotificationsEnabled: globalParams?.pushNotifications || false,
      driversWithTokens,
      totalDrivers: drivers.length,
    };
  }
}


