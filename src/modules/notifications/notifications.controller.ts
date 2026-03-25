/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { CacheInterceptor, CacheKey, CacheTTL } from '@nestjs/cache-manager';
import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { ResponseMessage } from '../../core/decorators/response-message.decorator';
import { Roles } from '../../core/decorators/roles.decorator';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import { Serialize } from '../../core/interceptors/serialize.interceptor';
import type { IUser } from '../../core/interfaces/user.interface';
import type { PaginatedResult } from '../../core/interfaces/paginated-result.interface';
import { EmptyResponseDto } from '../../shared/dto/base-response.dto';
import { UserRoles } from '../../shared/enums/accouts.enum';
import { NotificationStatus } from '../../shared/enums/notification.enum';
import { CreateNotificationDto } from './dto/create-notification.dto';
import {
  NotificationListResponseDto,
  NotificationResponseDto,
} from './dto/notification-response.dto';
import { QueryNotificationDto } from './dto/query-notification.dto';
import { UpdateNotificationDto } from './dto/update-notification.dto';
import { Notification } from './entities/notification.entity';
import { INotificationsService } from './interfaces/notifications-service.interface';

@ApiTags('Notifications')
@Controller('notifications')
export class NotificationsController {
  constructor(
    @Inject('INotificationsService')
    private readonly notificationsService: INotificationsService,
  ) { }

  @Post()
  @ResponseMessage('DATA_001')
  @Serialize(NotificationResponseDto)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create notification' })
  @ApiResponse({ type: NotificationResponseDto })
  create(
    @Body() createNotificationDto: CreateNotificationDto,
    @CurrentUser() user: IUser,
  ): Promise<Notification> {

    createNotificationDto.createdBy = user.id;
    createNotificationDto.updatedBy = user.id;
    return this.notificationsService.create(createNotificationDto);
  }

  @Get('list')
  @ResponseMessage('DATA_004')
  @Serialize(NotificationListResponseDto)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN, UserRoles.STAFF, UserRoles.DRIVER, UserRoles.USER)
  @UseInterceptors(CacheInterceptor)
  @CacheKey('notifications_list')
  @CacheTTL(120)
  @Throttle({ default: { limit: 50, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all notifications' })
  @ApiResponse({ type: NotificationListResponseDto })
  findAll(
    @Query() query: QueryNotificationDto,
    @CurrentUser() user: IUser,
  ): Promise<PaginatedResult<Notification>> {
    query.userId = user.id;
    return this.notificationsService.findAll(query);
  }

  @Get('broadcasts')
  @ResponseMessage('DATA_004')
  @Serialize(NotificationListResponseDto)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 50, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all broadcasts (admin only)' })
  @ApiResponse({ type: NotificationListResponseDto })
  findAllBroadcasts(
    @Query() query: QueryNotificationDto,
  ): Promise<PaginatedResult<Notification>> {
    query.isBroadcast = true;
    return this.notificationsService.findAll(query);
  }

  //
  @Get('account/:accountId')
  @ResponseMessage('DATA_004')
  @Serialize(NotificationListResponseDto)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN, UserRoles.STAFF, UserRoles.DRIVER, UserRoles.USER)
  @UseInterceptors(CacheInterceptor)
  @CacheKey('notifications_by_user')
  @CacheTTL(300)
  @Throttle({ default: { limit: 100, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get notifications by user' })
  @ApiResponse({ type: NotificationListResponseDto })
  findByUser(
    @Param('accountId') accountId: string,
    @Query() query: QueryNotificationDto,
    @CurrentUser() user: IUser,
  ): Promise<PaginatedResult<Notification>> {
    if (user.role === UserRoles.USER && accountId !== user.id) {
      accountId = user.id;
    }
    return this.notificationsService.findByUser(accountId, query);
  }

  @Get(':id')
  @ResponseMessage('DATA_004')
  @Serialize(NotificationResponseDto)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN, UserRoles.STAFF, UserRoles.DRIVER, UserRoles.USER)
  @UseInterceptors(CacheInterceptor)
  @CacheKey('notification_by_id')
  @CacheTTL(300)
  @Throttle({ default: { limit: 100, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get notification by ID' })
  @ApiResponse({ type: NotificationResponseDto })
  findOne(@Param('id') id: string): Promise<Notification> {
    return this.notificationsService.findOne(id);
  }

  @Patch(':id')
  @ResponseMessage('DATA_002')
  @Serialize(EmptyResponseDto)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update notification' })
  @ApiResponse({ type: EmptyResponseDto })
  async update(
    @Param('id') id: string,
    @Body() updateNotificationDto: UpdateNotificationDto,
    @CurrentUser() user: IUser,
  ): Promise<{ data: Record<string, never> }> {
    updateNotificationDto.updatedBy = user.id;
    await this.notificationsService.update(id, updateNotificationDto);
    return { data: {} };
  }

  @Patch(':id/read')
  @ResponseMessage('DATA_002')
  @Serialize(EmptyResponseDto)
  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 50, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mark notification as read' })
  @ApiResponse({ type: EmptyResponseDto })
  async markAsRead(
    @Param('id') id: string,
    @CurrentUser() user: IUser,
  ): Promise<{ data: Record<string, never> }> {
    console.log('=== Mark As Read Debug ===');
    console.log('Notification ID:', id);
    console.log('User ID:', user.id);
    console.log('User Role:', user.role);
    
    try {
      const result = await this.notificationsService.markAsRead(id, user.id);
      console.log('Mark as read result:', result);
      return { data: {} };
    } catch (error) {
      console.error('Mark as read error:', error);
      throw error;
    }
  }

  @Patch('mark-all-read')
  @ResponseMessage('DATA_002')
  @Serialize(EmptyResponseDto)
  @UseGuards(JwtAuthGuard)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Mark all notifications as read' })
  @ApiResponse({ type: EmptyResponseDto })
  async markAllAsRead(
    @CurrentUser() user: IUser,
  ): Promise<{ data: Record<string, never> }> {
    console.log('=== Mark All As Read Debug ===');
    console.log('User ID:', user.id);
    console.log('User Role:', user.role);
    
    try {
      await this.notificationsService.markAllAsRead(user.id);
      console.log('Mark all as read completed successfully');
      return { data: {} };
    } catch (error) {
      console.error('Mark all as read error:', error);
      throw error;
    }
  }

  @Patch(':id/send')
  @ResponseMessage('DATA_002')
  @Serialize(EmptyResponseDto)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Send notification' })
  @ApiResponse({ type: EmptyResponseDto })
  async sendNotification(
    @Param('id') id: string,
  ): Promise<{ data: Record<string, never> }> {
    await this.notificationsService.sendNotification(id);
    return { data: {} };
  }

  @Patch(':id/status/:status')
  @ResponseMessage('DATA_002')
  @Serialize(EmptyResponseDto)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update notification status' })
  @ApiResponse({ type: EmptyResponseDto })
  async updateStatus(
    @Param('id') id: string,
    @Param('status') status: NotificationStatus,
    @CurrentUser() user: IUser,
  ): Promise<{ data: Record<string, never> }> {
    await this.notificationsService.updateStatus(id, status, user.id);
    return { data: {} };
  }

  @Delete(':id')
  @ResponseMessage('DATA_003')
  @Serialize(EmptyResponseDto)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete notification' })
  @ApiResponse({ type: EmptyResponseDto })
  async remove(
    @Param('id') id: string,
  ): Promise<{ data: Record<string, never> }> {
    await this.notificationsService.remove(id);
    return { data: {} };
  }

  @Post('broadcast/drivers')
  @ResponseMessage('DATA_001')
  @Serialize(EmptyResponseDto)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Broadcast notification to all drivers' })
  @ApiResponse({ type: EmptyResponseDto })
  async broadcastToDrivers(
    @Body() dto: any,
    @CurrentUser() user: IUser,
  ): Promise<{ data: { sent: number } }> {
    const sent = await this.notificationsService.broadcastToDrivers(dto, user.id);
    return { data: { sent } };
  }

  @Post('broadcast/users')
  @ResponseMessage('DATA_001')
  @Serialize(EmptyResponseDto)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Broadcast notification to all users' })
  @ApiResponse({ type: EmptyResponseDto })
  async broadcastToUsers(
    @Body() dto: any,
    @CurrentUser() user: IUser,
  ): Promise<{ data: { sent: number } }> {
    const sent = await this.notificationsService.broadcastToUsers(dto, user.id);
    return { data: { sent } };
  }

  @Post('broadcast')
  @ResponseMessage('DATA_001')
  @Serialize(EmptyResponseDto)
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRoles.ADMIN)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Flexible broadcast - send to specific users/drivers or all by role' })
  @ApiResponse({ type: EmptyResponseDto })
  async broadcast(
    @Body() dto: any,
    @CurrentUser() user: IUser,
  ): Promise<{ data: { sent: number } }> {
    const sent = await this.notificationsService.broadcast(dto, user.id);
    return { data: { sent } };
  }
}
