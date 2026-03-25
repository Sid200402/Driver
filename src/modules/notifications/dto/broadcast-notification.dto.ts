/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { IsNotEmpty, IsString, IsOptional, IsEnum, IsArray } from 'class-validator';
import { NotificationPriority, NotificationCategory } from '../../../shared/enums/notification.enum';
import { UserRoles } from '../../../shared/enums/accouts.enum';

export class BroadcastNotificationDto {
  @IsString()
  @IsNotEmpty()
  title: string;

  @IsString()
  @IsNotEmpty()
  message: string;

  @IsOptional()
  @IsString()
  imageUrl?: string;

  @IsOptional()
  @IsEnum(NotificationPriority)
  priority?: NotificationPriority = NotificationPriority.NORMAL;

  @IsOptional()
  @IsEnum(NotificationCategory)
  category?: NotificationCategory = NotificationCategory.PROMOTIONAL;

  @IsOptional()
  @IsEnum(UserRoles)
  targetRole?: UserRoles; // DRIVER or USER

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  userIds?: string[]; // Specific user IDs (optional)
}
