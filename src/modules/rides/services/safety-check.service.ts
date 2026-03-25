/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 */

import { Injectable, HttpStatus, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Ride } from '../entities/ride.entity';
import { SafetyCheck } from '../entities/safety-check.entity';
import { SendSafetyCheckDto, ReplySafetyCheckDto } from '../dto/safety-check.dto';
import { NotificationsService } from '../../notifications/notifications.service';
import { RideGateway } from '../../websocket/ride.gateway';
import { CustomException } from '../../../shared/exceptions/custom.exception';
import { MESSAGE_CODES } from '../../../shared/constants/message-codes';
import { MessageType } from '../../../shared/enums/message-type.enum';
import { RideStatus } from '../../../shared/enums/ride-status.enum';
import { NotificationType, NotificationCategory, NotificationPriority } from '../../../shared/enums/notification.enum';

@Injectable()
export class SafetyCheckService {
  constructor(
    @InjectRepository(Ride)
    private readonly rideRepository: Repository<Ride>,
    @InjectRepository(SafetyCheck)
    private readonly safetyCheckRepository: Repository<SafetyCheck>,
    private readonly notificationsService: NotificationsService,
    private readonly rideGateway: RideGateway,
  ) {}

  async sendSafetyCheck(dto: SendSafetyCheckDto, adminId: string): Promise<SafetyCheck> {
    const ride = await this.rideRepository.findOne({
      where: { id: dto.rideId },
      relations: ['userAccount'],
    });

    if (!ride) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    if (ride.status !== RideStatus.IN_PROGRESS) {
      throw new BadRequestException('Safety check can only be sent for rides in progress');
    }

    const safetyCheck = this.safetyCheckRepository.create({
      rideId: dto.rideId,
      userId: ride.userAccountId,
      message: dto.message,
      options: dto.options || [],
      sentBy: adminId,
    });

    const saved = await this.safetyCheckRepository.save(safetyCheck);

    // Send FCM notification
    await this.notificationsService.create({
      title: '🛡️ Safety Check',
      message: dto.message,
      type: NotificationType.PUSH,
      category: NotificationCategory.SYSTEM,
      priority: NotificationPriority.URGENT,
      userIds: [ride.userAccountId],
      createdBy: adminId,
    });

    // Send WebSocket notification with options
    this.rideGateway.sendNotificationToUser(ride.userAccountId, {
      type: 'SAFETY_CHECK',
      safetyCheckId: saved.id,
      rideId: dto.rideId,
      message: dto.message,
      options: dto.options || [],
      timestamp: new Date().toISOString(),
    });

    return saved;
  }

  async replySafetyCheck(safetyCheckId: string, dto: ReplySafetyCheckDto, userId: string): Promise<SafetyCheck> {
    const safetyCheck = await this.safetyCheckRepository.findOne({
      where: { id: safetyCheckId },
      relations: ['ride'],
    });

    if (!safetyCheck) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    if (safetyCheck.userId !== userId) {
      throw new BadRequestException('You can only reply to your own safety checks');
    }

    if (safetyCheck.reply) {
      throw new BadRequestException('Safety check already replied');
    }

    safetyCheck.reply = dto.reply;
    safetyCheck.isCustomReply = dto.isCustom || false;
    safetyCheck.repliedAt = new Date();

    const saved = await this.safetyCheckRepository.save(safetyCheck);

    // Notify admin via WebSocket
    this.rideGateway.sendNotificationToUser(safetyCheck.sentBy, {
      type: 'SAFETY_CHECK_REPLY',
      safetyCheckId: saved.id,
      rideId: safetyCheck.rideId,
      userId: userId,
      reply: dto.reply,
      isCustom: dto.isCustom || false,
      timestamp: new Date().toISOString(),
    });

    return saved;
  }

  async getSafetyChecks(rideId: string): Promise<SafetyCheck[]> {
    return this.safetyCheckRepository.find({
      where: { rideId },
      order: { createdAt: 'DESC' },
    });
  }
}
