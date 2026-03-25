/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Controller, Get, Post, Body, Patch, Param, Delete, Query, HttpStatus, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { Permissions } from '../../core/decorators/permissions.decorator';
import { Roles } from '../../core/decorators/roles.decorator';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../core/guards/permissions.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import type { IUser } from '../../core/interfaces/user.interface';
import { UserRoles } from '../../shared/enums/accouts.enum';
import { PermissionType } from '../../shared/enums/permissions.enum';
import { MESSAGE_CODES } from '../../shared/constants/message-codes';
import { MessageType } from '../../shared/enums/message-type.enum';
import { DefaultStatus } from '../../shared/enums/status.enum';
import { CarCompanyService } from './car-company.service';
import { CreateCarCompanyDto } from './dto/create-car-company.dto';
import { QueryCarCompanyDto } from './dto/query-car-company.dto';
import { UpdateCarCompanyDto } from './dto/update-car-company.dto';

@Controller('car-company')
@ApiTags('Car Company')
export class CarCompanyController {
  constructor(private readonly carCompanyService: CarCompanyService) { }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.CREATE, 'master_data')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create car company' })
  async create(@Body() createDto: CreateCarCompanyDto, @CurrentUser() user: IUser) {
    const result = await this.carCompanyService.create(createDto);
    return {
      statusCode: HttpStatus.CREATED,
      messageCode: MESSAGE_CODES.SUCCESS,
      messageType: MessageType.SUCCESS,
      data: result,
    };
  }

  @Get()
  @ApiOperation({ summary: 'Get all car companies' })
  async findAll(@Query() query: QueryCarCompanyDto) {
    const [result, count] = await this.carCompanyService.findAll(query);
    return {
      statusCode: HttpStatus.OK,
      messageCode: MESSAGE_CODES.SUCCESS,
      messageType: MessageType.SUCCESS,
      data: { result, count },
    };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const result = await this.carCompanyService.findOne(id);
    return {
      statusCode: HttpStatus.OK,
      messageCode: MESSAGE_CODES.SUCCESS,
      messageType: MessageType.SUCCESS,
      data: result,
    };
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'master_data')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update car company' })
  async update(@Param('id') id: string, @Body() updateDto: UpdateCarCompanyDto, @CurrentUser() user: IUser) {
    const result = await this.carCompanyService.update(id, updateDto);
    return {
      statusCode: HttpStatus.OK,
      messageCode: MESSAGE_CODES.SUCCESS,
      messageType: MessageType.SUCCESS,
      data: result,
    };
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'master_data')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update car company status' })
  async updateStatus(@Param('id') id: string, @Body('status') status: DefaultStatus, @CurrentUser() user: IUser) {
    const result = await this.carCompanyService.updateStatus(id, status);
    return {
      statusCode: HttpStatus.OK,
      messageCode: MESSAGE_CODES.SUCCESS,
      messageType: MessageType.SUCCESS,
      data: result,
    };
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard, PermissionsGuard)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.DELETE, 'master_data')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Delete car company' })
  async remove(@Param('id') id: string, @CurrentUser() user: IUser) {
    await this.carCompanyService.remove(id);
    return {
      statusCode: HttpStatus.OK,
      messageCode: MESSAGE_CODES.SUCCESS,
      messageType: MessageType.SUCCESS,
    };
  }
}
