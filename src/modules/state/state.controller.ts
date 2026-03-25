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
  Inject,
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
import { ResponseMessage } from '../../core/decorators/response-message.decorator';
import { Roles } from '../../core/decorators/roles.decorator';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import type { IUser } from '../../core/interfaces/user.interface';
import { UserRoles } from '../../shared/enums/accouts.enum';
import { DefaultStatus } from '../../shared/enums/status.enum';
import { CreateStateDto } from './dto/create-state.dto';
import { QueryStateDto } from './dto/query-state.dto';
import {
  StateListResponseDto,
  StateResponseDto,
} from './dto/state-response.dto';
import { UpdateStateDto } from './dto/update-state.dto';
import { State } from './entities/state.entity';
import type { IStateService } from './interfaces/state-service.interface';

@ApiTags('States')
@Controller('states')
@ApiBearerAuth()
export class StateController {
  constructor(
    @Inject('IStateService') private readonly stateService: IStateService,
  ) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ResponseMessage('DATA_001')
  @Roles(UserRoles.ADMIN)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Create new state' })
  create(
    @Body() createStateDto: CreateStateDto,
    @CurrentUser() user: IUser,
  ): Promise<State> {
    return this.stateService.create(createStateDto);
  }

  @Get('list')
  @ResponseMessage('DATA_004')
  @ApiOperation({ summary: 'Get all states' })
  async findList(@Query() query: QueryStateDto) {
    const result = await this.stateService.findAll(query);
    return { result: result.data, count: result.total };
  }

  @Get()
  @ResponseMessage('DATA_004')
  @ApiOperation({ summary: 'Get all states' })
  async findAll(@Query() query: QueryStateDto) {
    const result = await this.stateService.findAll(query);
    return { result: result.data, count: result.total };
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ResponseMessage('DATA_002')
  @Roles(UserRoles.ADMIN)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Update state' })
  async update(
    @Param('id') id: string,
    @Body() updateStateDto: UpdateStateDto,
    @CurrentUser() user: IUser,
  ): Promise<{ data: Record<string, never> }> {
    await this.stateService.update(id, updateStateDto);
    return { data: {} };
  }

  @Patch(':id/:status')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ResponseMessage('DATA_002')
  @Roles(UserRoles.ADMIN)
  @Throttle({ default: { limit: 20, ttl: 60000 } })
  @ApiOperation({ summary: 'Update state status' })
  async status(
    @Param('id') id: string,
    @Param('status') status: DefaultStatus,
    @CurrentUser() user: IUser,
  ): Promise<{ data: Record<string, never> }> {
    await this.stateService.status(id, status, user.id);
    return { data: {} };
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @ResponseMessage('DATA_002')
  @Roles(UserRoles.ADMIN)
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @ApiOperation({ summary: 'Delete state' })
  async delete(
    @Param('id') id: string,
    @CurrentUser() user: IUser,
  ): Promise<{ data: Record<string, never> }> {
    await this.stateService.status(id, DefaultStatus.DELETED, user.id);
    return { data: {} };
  }
}


