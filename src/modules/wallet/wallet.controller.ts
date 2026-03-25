/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Controller, Get, Post, Body, Param, Query, UseGuards, Res, HttpStatus } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { FastifyReply } from 'fastify';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { Roles } from '../../core/decorators/roles.decorator';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import { PermissionsGuard } from '../../core/guards/permissions.guard';
import { Permissions } from '../../core/decorators/permissions.decorator';
import { PermissionType } from '../../shared/enums/permissions.enum';
import { UserRoles } from '../../shared/enums/accouts.enum';
import { MESSAGE_CODES } from '../../shared/constants/message-codes';
import { MessageType } from '../../shared/enums/message-type.enum';
import { createSuccessResponse } from '../../shared/utils/response.util';
import { WalletService } from './wallet.service';
import { WalletReportService } from './wallet-report.service';
import { DeductWalletDto } from './dto/deduct-wallet.dto';
import { QueryWalletTransactionDto } from './dto/query-wallet-transaction.dto';
import { QueryWalletDto } from './dto/query-wallet.dto';
import { RechargeWalletDto } from './dto/recharge-wallet.dto';
import { RefundWalletDto } from './dto/refund-wallet.dto';
import { GenerateWalletReportDto } from './dto/generate-wallet-report.dto';
import { CreatePaymentOrderDto, VerifyPaymentDto } from './dto/payment-order.dto';
import type { IUser } from '../../core/interfaces/user.interface';

@ApiTags('Wallet')
@Controller('wallet')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class WalletController {
  constructor(
    private readonly walletService: WalletService,
    private readonly walletReportService: WalletReportService,
  ) { }

  @Get('driver/balance')
  @Roles(UserRoles.DRIVER)
  @Throttle({ default: { limit: 50, ttl: 60000 } })
  @ApiOperation({ summary: 'Get driver wallet balance' })
  async getDriverBalance(@CurrentUser() user: IUser) {
    const result = await this.walletService.getBalance(user.id);
    return createSuccessResponse(MESSAGE_CODES.DATA_RETRIEVED, MessageType.SUCCESS, result);
  }

  @Post('driver/create-payment-order')
  @Roles(UserRoles.DRIVER)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Create payment order for online wallet recharge' })
  async createPaymentOrder(@Body() dto: CreatePaymentOrderDto, @CurrentUser() user: IUser) {
    const result = await this.walletService.createPaymentOrder(user.id, dto);
    return createSuccessResponse(MESSAGE_CODES.DATA_CREATED, MessageType.SUCCESS, result);
  }

  @Post('driver/verify-payment')
  @Roles(UserRoles.DRIVER)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Verify payment and complete wallet recharge' })
  async verifyPayment(@Body() dto: VerifyPaymentDto, @CurrentUser() user: IUser) {
    const result = await this.walletService.verifyAndCompleteRecharge(user.id, dto);
    return createSuccessResponse(MESSAGE_CODES.DATA_CREATED, MessageType.SUCCESS, result);
  }

  @Get('driver/earnings')
  @Roles(UserRoles.DRIVER)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Get driver earnings from completed rides' })
  async getDriverEarnings(@Query() query: QueryWalletTransactionDto, @CurrentUser() user: IUser) {
    const result = await this.walletService.getDriverEarnings(user.id, query);
    return createSuccessResponse(MESSAGE_CODES.DATA_RETRIEVED, MessageType.SUCCESS, result);
  }

  @Get('driver/commissions')
  @Roles(UserRoles.DRIVER)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Get driver commission list from completed rides' })
  async getDriverCommissions(@Query() query: QueryWalletTransactionDto, @CurrentUser() user: IUser) {
    const result = await this.walletService.getDriverCommissions(user.id, query);
    return createSuccessResponse(MESSAGE_CODES.DATA_RETRIEVED, MessageType.SUCCESS, result);
  }

  @Get('driver/transactions')
  @Roles(UserRoles.DRIVER)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Get driver wallet transaction history' })
  async getDriverTransactions(@Query() query: QueryWalletTransactionDto, @CurrentUser() user: IUser) {
    query.accountId = user.id;
    const [result, count] = await this.walletService.getTransactions(query);
    return createSuccessResponse(MESSAGE_CODES.DATA_RETRIEVED, MessageType.SUCCESS, { transactions: result, total: count });
  }

  @Get('driver/threshold')
  @Roles(UserRoles.DRIVER)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Get wallet threshold for driver services' })
  async getDriverThreshold(@CurrentUser() user: IUser) {
    const result = await this.walletService.getDriverThreshold(user.id);
    return createSuccessResponse(MESSAGE_CODES.DATA_RETRIEVED, MessageType.SUCCESS, result);
  }

  @Post('webhook/:gateway')
  @Throttle({ default: { limit: 100, ttl: 60000 } })
  @ApiOperation({ summary: 'Payment gateway webhook endpoint' })
  async handleWebhook(@Param('gateway') gateway: string, @Body() payload: any) {
    await this.walletService.handlePaymentWebhook(gateway, payload);
    return { success: true };
  }

  @Get('admin/balance/:accountId')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionType.READ, 'wallet')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 50, ttl: 60000 } })
  @ApiOperation({ summary: 'Admin: Get any account wallet balance' })
  async getBalance(@Param('accountId') accountId: string) {
    const result = await this.walletService.getBalance(accountId);
    return createSuccessResponse(MESSAGE_CODES.DATA_RETRIEVED, MessageType.SUCCESS, result);
  }

  @Get('admin/balances')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionType.READ, 'wallet')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Admin: Get all wallet balances' })
  async getAllBalances(@Query() query: QueryWalletDto) {
    const result = await this.walletService.getAllBalances(query);
    return createSuccessResponse(MESSAGE_CODES.DATA_RETRIEVED, MessageType.SUCCESS, { wallets: result.data, total: result.total });
  }

  @Get('admin/stats')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionType.READ, 'wallet')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Admin: Get wallet statistics' })
  async getWalletStats() {
    const result = await this.walletService.getWalletStats();
    return createSuccessResponse(MESSAGE_CODES.DATA_RETRIEVED, MessageType.SUCCESS, result);
  }

  @Post('admin/recharge')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionType.CREATE, 'wallet')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Admin: Manual recharge for any wallet' })
  async recharge(@Body() rechargeDto: RechargeWalletDto) {
    const result = await this.walletService.recharge(rechargeDto);
    return createSuccessResponse(MESSAGE_CODES.DATA_CREATED, MessageType.SUCCESS, result);
  }

  @Post('admin/deduct')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionType.CREATE, 'wallet')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Admin: Deduct from any wallet' })
  async deduct(@Body() deductDto: DeductWalletDto) {
    const result = await this.walletService.deduct(deductDto);
    return createSuccessResponse(MESSAGE_CODES.DATA_CREATED, MessageType.SUCCESS, result);
  }

  @Post('admin/refund')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionType.CREATE, 'wallet')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Admin: Process refund to any wallet' })
  async refund(@Body() refundDto: RefundWalletDto) {
    const result = await this.walletService.refund(refundDto);
    return createSuccessResponse(MESSAGE_CODES.DATA_CREATED, MessageType.SUCCESS, result);
  }

  @Get('admin/transactions/:accountId')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionType.READ, 'wallet')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Admin: Get transactions for a particular account' })
  async getAccountTransactions(@Param('accountId') accountId: string, @Query() query: QueryWalletTransactionDto) {
    query.accountId = accountId;
    const [result, count] = await this.walletService.getTransactions(query);
    return createSuccessResponse(MESSAGE_CODES.DATA_RETRIEVED, MessageType.SUCCESS, { transactions: result, total: count });
  }

  @Get('admin/transactions')
  @UseGuards(PermissionsGuard)
  @Permissions(PermissionType.READ, 'wallet')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 30, ttl: 60000 } })
  @ApiOperation({ summary: 'Admin: Get all wallet transactions' })
  async getTransactions(@Query() query: QueryWalletTransactionDto) {
    const [result, count] = await this.walletService.getTransactions(query);
    return createSuccessResponse(MESSAGE_CODES.DATA_RETRIEVED, MessageType.SUCCESS, { transactions: result, total: count });
  }

  @Post('admin/reports/generate')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @ApiOperation({ summary: 'Admin: Generate wallet transactions report (Excel/PDF)' })
  async generateWalletReport(
    @Body() generateReportDto: GenerateWalletReportDto,
    @CurrentUser() user: IUser,
    @Res() res: FastifyReply
  ) {
    try {
      const reportBuffer = await this.walletReportService.generateWalletReport(
        generateReportDto,
        user.id,
        user.role
      );

      const filename = `wallet-transactions-report-${new Date().toISOString().split('T')[0]}.${generateReportDto.exportFormat}`;
      const contentType = generateReportDto.exportFormat === 'excel' 
        ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        : 'application/pdf';

      res.header('Content-Type', contentType);
      res.header('Content-Disposition', `attachment; filename="${filename}"`);
      res.header('Content-Length', reportBuffer.length.toString());
      
      return res.send(reportBuffer);
    } catch (error) {
      return res.status(HttpStatus.INTERNAL_SERVER_ERROR).send({
        success: false,
        message: error.message || 'Failed to generate report',
        code: error.code || 'REPORT_GENERATION_FAILED'
      });
    }
  }
}
