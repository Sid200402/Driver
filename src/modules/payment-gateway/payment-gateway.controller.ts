/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ResponseMessage } from '../../core/decorators/response-message.decorator';
import { CreatePaymentGatewayDto } from './dto/create-payment-gateway.dto';
import { QueryPaymentGatewayDto } from './dto/query-payment-gateway.dto';
import { SwitchModeDto } from './dto/switch-mode.dto';
import { ToggleStatusDto } from './dto/toggle-status.dto';
import { UpdateConfigDto } from './dto/update-config.dto';
import { UpdatePaymentGatewayDto } from './dto/update-payment-gateway.dto';
import { PaymentGatewayService } from './payment-gateway.service';

@ApiTags('Payment Gateway')
@Controller('payment-gateway')
export class PaymentGatewayController {
  constructor(private readonly paymentGatewayService: PaymentGatewayService) {}

  @Post()
  @ResponseMessage('DATA_001')
  @ApiOperation({ summary: 'Create payment gateway config' })
  async create(@Body() createDto: CreatePaymentGatewayDto) {
    await this.paymentGatewayService.create(createDto);
    return { data: {} };
  }

  @Get()
  @ResponseMessage('DATA_004')
  @ApiOperation({ summary: 'Get all payment gateways' })
  async findAll(@Query() query: QueryPaymentGatewayDto) {
    const result = await this.paymentGatewayService.findAll(query);
    return { data: result.data, total: result.total };
  }

  @Get(':id')
  @ResponseMessage('DATA_004')
  @ApiOperation({ summary: 'Get payment gateway by ID' })
  async findOne(@Param('id') id: string) {
    const result = await this.paymentGatewayService.findOne(id);
    return { result };
  }

  @Patch(':id')
  @ResponseMessage('DATA_002')
  @ApiOperation({ summary: 'Update payment gateway' })
  async update(@Param('id') id: string, @Body() updateDto: UpdatePaymentGatewayDto) {
    await this.paymentGatewayService.update(id, updateDto);
    return { data: {} };
  }

  @Get('config/:provider')
  @ResponseMessage('DATA_004')
  @ApiOperation({ summary: 'Get configuration for provider' })
  async getConfig(@Param('provider') provider: string, @Query('testMode') testMode: string = 'true') {
    const isTestMode = testMode === 'true';
    const result = await this.paymentGatewayService.getConfig(provider, isTestMode);
    return { result };
  }

  @Patch('config/:provider')
  @ResponseMessage('DATA_002')
  @ApiOperation({ summary: 'Update configuration' })
  async updateConfig(@Param('provider') provider: string, @Body() updateDto: UpdateConfigDto, @Query('testMode') testMode: string = 'true') {
    const isTestMode = testMode === 'true';
    await this.paymentGatewayService.updateConfig(provider, updateDto, isTestMode);
    return { data: {} };
  }

  @Patch('mode/:provider')
  @ResponseMessage('DATA_002')
  @ApiOperation({ summary: 'Switch gateway mode (test/live)' })
  async switchMode(@Param('provider') provider: string, @Body() body: SwitchModeDto) {
    await this.paymentGatewayService.switchMode(provider, body.isTestMode);
    return { data: {} };
  }

  @Get('active-config/:provider')
  @ResponseMessage('DATA_004')
  @ApiOperation({ summary: 'Get active configuration based on gateway mode' })
  async getActiveConfig(@Param('provider') provider: string) {
    const result = await this.paymentGatewayService.getActiveConfig(provider);
    return { result };
  }

  @Patch('status/:provider')
  @ResponseMessage('DATA_002')
  @ApiOperation({ summary: 'Activate/Deactivate payment gateway' })
  async toggleStatus(@Param('provider') provider: string, @Body() body: ToggleStatusDto) {
    await this.paymentGatewayService.toggleStatus(provider, body.status);
    return { data: {} };
  }
}

