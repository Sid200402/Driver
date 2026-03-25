/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Controller, Get, Post, Body, Patch, Param, Delete, Query, HttpStatus } from '@nestjs/common';
import { MESSAGE_CODES } from '../../shared/constants/message-codes';
import { MessageType } from '../../shared/enums/message-type.enum';
import { DefaultStatus } from '../../shared/enums/status.enum';
import { WalletThresholdService } from './wallet-threshold.service';
import { CreateWalletThresholdDto } from './dto/create-wallet-threshold.dto';
import { QueryWalletThresholdDto } from './dto/query-wallet-threshold.dto';
import { UpdateWalletThresholdDto } from './dto/update-wallet-threshold.dto';

@Controller('wallet-threshold')
export class WalletThresholdController {
  constructor(private readonly walletThresholdService: WalletThresholdService) {}

  @Post()
  async create(@Body() createDto: CreateWalletThresholdDto) {
    const result = await this.walletThresholdService.create(createDto);
    return {
      statusCode: HttpStatus.CREATED,
      messageCode: MESSAGE_CODES.SUCCESS,
      messageType: MessageType.SUCCESS,
      data: result,
    };
  }

  @Get()
  async findAll(@Query() query: QueryWalletThresholdDto) {
    const [result, count] = await this.walletThresholdService.findAll(query);
    return {
      statusCode: HttpStatus.OK,
      messageCode: MESSAGE_CODES.SUCCESS,
      messageType: MessageType.SUCCESS,
      data: { result, count },
    };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const result = await this.walletThresholdService.findOne(id);
    return {
      statusCode: HttpStatus.OK,
      messageCode: MESSAGE_CODES.SUCCESS,
      messageType: MessageType.SUCCESS,
      data: result,
    };
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() updateDto: UpdateWalletThresholdDto) {
    const result = await this.walletThresholdService.update(id, updateDto);
    return {
      statusCode: HttpStatus.OK,
      messageCode: MESSAGE_CODES.SUCCESS,
      messageType: MessageType.SUCCESS,
      data: result,
    };
  }

  @Patch(':id/status')
  async updateStatus(@Param('id') id: string, @Body('status') status: DefaultStatus) {
    const result = await this.walletThresholdService.updateStatus(id, status);
    return {
      statusCode: HttpStatus.OK,
      messageCode: MESSAGE_CODES.SUCCESS,
      messageType: MessageType.SUCCESS,
      data: result,
    };
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    await this.walletThresholdService.remove(id);
    return {
      statusCode: HttpStatus.OK,
      messageCode: MESSAGE_CODES.SUCCESS,
      messageType: MessageType.SUCCESS,
    };
  }
}
