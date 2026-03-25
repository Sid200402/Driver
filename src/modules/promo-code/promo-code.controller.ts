/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { Permissions } from '../../core/decorators/permissions.decorator';
import { ResponseMessage } from '../../core/decorators/response-message.decorator';
import { Roles } from '../../core/decorators/roles.decorator';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../core/guards/permissions.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import { Serialize } from '../../core/interceptors/serialize.interceptor';
import type { IUser } from '../../core/interfaces/user.interface';
import { EmptyResponseDto } from '../../shared/dto/base-response.dto';
import { UserRoles } from '../../shared/enums/accouts.enum';
import { PermissionType } from '../../shared/enums/permissions.enum';
import { PromoCodeService } from './promo-code.service';
import { CreatePromoCodeDto } from './dto/create-promo-code.dto';
import { AssignPromoCodeDto } from './dto/assign-promo-code.dto';
import { PromoCodeQueryDto } from './dto/promo-code-query.dto';
import { PromoCodeListResponseDto, PromoCodeResponseDto, PromoCodeStatsDto } from './dto/promo-code-response.dto';
import { RedeemPromoCodeDto, RedemptionListResponseDto, RedemptionQueryDto } from './dto/redemption.dto';

@ApiTags('Promo Codes')
@Controller('promo-codes')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
export class PromoCodeController {
  constructor(private readonly promoCodeService: PromoCodeService) { }

  // POST METHODS
  @Post()
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_001')
  @Serialize(PromoCodeResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.CREATE, 'promo_codes')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Create new promo code' })
  @ApiResponse({ type: PromoCodeResponseDto })
  async createPromoCode(
    @Body() createDto: CreatePromoCodeDto,
    @CurrentUser() user: IUser,
  ): Promise<any> {
    createDto.createdBy = user.id;
    return this.promoCodeService.createPromoCode(createDto);
  }

  @Post(':id/assign')
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_002')
  @Serialize(EmptyResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'promo_codes')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Assign promo code to users/segments' })
  @ApiResponse({ type: EmptyResponseDto })
  async assignPromoCode(
    @Param('id') id: string,
    @Body() assignDto: AssignPromoCodeDto,
    @CurrentUser() user: IUser,
  ): Promise<{ data: { assigned: number } }> {
    const count = await this.promoCodeService.assignPromoCode(id, assignDto, user.id);
    return { data: { assigned: count } };
  }

  @Post('redeem')
  @ResponseMessage('DATA_001')
  @Serialize(EmptyResponseDto)
  @Roles(UserRoles.USER, UserRoles.DRIVER)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({ summary: 'Redeem promo code' })
  @ApiResponse({ type: EmptyResponseDto })
  async redeemPromoCode(
    @Body() redeemDto: RedeemPromoCodeDto,
    @CurrentUser() user: IUser,
  ): Promise<{ data: Record<string, never> }> {
    await this.promoCodeService.redeemPromoCode(user.id, redeemDto);
    return { data: {} };
  }

  // GET METHODS
  @Get('available')
  @ResponseMessage('DATA_004')
  @Serialize(PromoCodeListResponseDto)
  @Roles(UserRoles.USER, UserRoles.DRIVER)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Get available promo codes for user/driver' })
  @ApiResponse({ type: PromoCodeListResponseDto })
  async getAvailablePromoCodes(
    @CurrentUser() user: IUser,
    @Query() query: PromoCodeQueryDto,
  ): Promise<{ result: any[]; count: number }> {
    query.status = 'ACTIVE' as any;
    return this.promoCodeService.findAvailablePromoCodes(user.id, query);
  }

  @Get('my-redemptions')
  @ResponseMessage('DATA_004')
  @Serialize(RedemptionListResponseDto)
  @Roles(UserRoles.USER, UserRoles.DRIVER)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Get my promo code redemptions' })
  @ApiResponse({ type: RedemptionListResponseDto })
  async getMyRedemptions(
    @CurrentUser() user: IUser,
    @Query() query: RedemptionQueryDto,
  ): Promise<{ result: any[]; count: number }> {
    return this.promoCodeService.findRedemptionsByUser(user.id, query);
  }

  @Get('stats')
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_004')
  @Serialize(PromoCodeStatsDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'promo_codes')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Get promo code statistics' })
  @ApiResponse({ type: PromoCodeStatsDto })
  async getPromoCodeStats(): Promise<any> {
    return this.promoCodeService.getPromoCodeStats();
  }

  @Get('redemptions')
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_004')
  @Serialize(RedemptionListResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'promo_codes')
  @Throttle({ default: { limit: 50, ttl: 60000 } })
  @ApiOperation({ summary: 'Get all redemptions' })
  @ApiResponse({ type: RedemptionListResponseDto })
  async findAllRedemptions(@Query() query: RedemptionQueryDto): Promise<{ result: any[]; count: number }> {
    return this.promoCodeService.findAllRedemptions(query);
  }

  @Get()
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_004')
  @Serialize(PromoCodeListResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'promo_codes')
  @Throttle({ default: { limit: 50, ttl: 60000 } })
  @ApiOperation({ summary: 'Get all promo codes' })
  @ApiResponse({ type: PromoCodeListResponseDto })
  async findAllPromoCodes(@Query() query: PromoCodeQueryDto): Promise<{ result: any[]; count: number }> {
    return this.promoCodeService.findAllPromoCodes(query);
  }

  @Get(':id')
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_004')
  @Serialize(PromoCodeResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'promo_codes')
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Get promo code by ID' })
  @ApiResponse({ type: PromoCodeResponseDto })
  async findPromoCodeById(@Param('id') id: string): Promise<any> {
    return this.promoCodeService.findPromoCodeById(id);
  }

  @Patch(':id')
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_002')
  @Serialize(PromoCodeResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'promo_codes')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Update promo code' })
  @ApiResponse({ type: PromoCodeResponseDto })
  async updatePromoCode(
    @Param('id') id: string,
    @Body() updateDto: CreatePromoCodeDto,
    @CurrentUser() user: IUser,
  ): Promise<any> {
    return this.promoCodeService.updatePromoCode(id, updateDto, user.id);
  }

  @Delete(':id')
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_003')
  @Serialize(EmptyResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.DELETE, 'promo_codes')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Hard delete promo code (permanent)' })
  @ApiResponse({ type: EmptyResponseDto })
  async deletePromoCode(
    @Param('id') id: string,
    @CurrentUser() user: IUser,
  ): Promise<{ data: Record<string, never> }> {
    await this.promoCodeService.hardDeletePromoCode(id, user.id);
    return { data: {} };
  }
}