/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Body, Controller, Get, Post, Patch, Delete, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { ResponseMessage } from '../../core/decorators/response-message.decorator';
import { CreatePaymentSettingsDto } from './dto/create-payment-settings.dto';
import { UpdatePaymentSettingsDto } from './dto/update-payment-settings.dto';
import { QueryPaymentSettingsDto } from './dto/query-payment-settings.dto';
import { PaymentSettingsService } from './payment-settings.service';

@ApiTags('Payment Settings')
@Controller('payment-settings')
export class PaymentSettingsController {
  constructor(private readonly paymentSettingsService: PaymentSettingsService) {}

  @Post()
  @ResponseMessage('DATA_001')
  @ApiOperation({ summary: 'Create payment settings' })
  async create(@Body() createDto: CreatePaymentSettingsDto) {
    const result = await this.paymentSettingsService.create(createDto);
    return { result };
  }

  @Get()
  @ResponseMessage('DATA_004')
  @ApiOperation({ summary: 'Get all payment settings' })
  async findAll(@Query() query: QueryPaymentSettingsDto) {
    const result = await this.paymentSettingsService.findAll(query);
    return { result };
  }

  @Get(':id')
  @ResponseMessage('DATA_004')
  @ApiOperation({ summary: 'Get payment settings by ID' })
  async findOne(@Param('id') id: string) {
    const result = await this.paymentSettingsService.findOne(id);
    return { result };
  }

  @Patch(':id')
  @ResponseMessage('DATA_002')
  @ApiOperation({ summary: 'Update payment settings' })
  async update(@Param('id') id: string, @Body() updateDto: UpdatePaymentSettingsDto) {
    const result = await this.paymentSettingsService.update(id, updateDto);
    return { result };
  }

  @Delete(':id')
  @ResponseMessage('DATA_003')
  @ApiOperation({ summary: 'Delete payment settings' })
  async remove(@Param('id') id: string) {
    await this.paymentSettingsService.remove(id);
    return { data: {} };
  }
}

