/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { Permissions } from '../../core/decorators/permissions.decorator';
import { ResponseMessage } from '../../core/decorators/response-message.decorator';
import { Roles } from '../../core/decorators/roles.decorator';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../core/guards/permissions.guard';
import { RolesGuard } from '../../core/guards/roles.guard';
import type { IUser } from '../../core/interfaces/user.interface';
import { EmptyResponseDto } from '../../shared/dto/base-response.dto';
import { UserRoles } from '../../shared/enums/accouts.enum';
import { PermissionType } from '../../shared/enums/permissions.enum';
import { DefaultStatus } from '../../shared/enums/status.enum';
import { CreateTaxMasterDto } from './dto/create-tax-master.dto';
import { QueryTaxMasterDto } from './dto/query-tax-master.dto';
import { UpdateTaxMasterDto } from './dto/update-tax-master.dto';
import { TaxMasterService } from './tax-master.service';
import { AuthGuard } from '@nestjs/passport';

@ApiTags('Tax Master')
@Controller('tax-master')
@UseGuards(AuthGuard('jwt'), RolesGuard)
export class TaxMasterController {
  constructor(private readonly taxMasterService: TaxMasterService) { }

  @Post()
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_001')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.CREATE, 'tax_master')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create tax master' })
  async create(
    @Body() createDto: CreateTaxMasterDto,
    @CurrentUser() user: IUser,
  ) {
    createDto.createdBy = user.id;
    createDto.updatedBy = user.id;
    const taxMaster = await this.taxMasterService.create(createDto);
    return { data: taxMaster };
  }


  @Get()
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_004')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'tax_master')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all tax masters' })
  async findAll(@Query() query: QueryTaxMasterDto) {
    const result = await this.taxMasterService.findAll(query);
    return result;
  }

  @Get('public')
  @ResponseMessage('DATA_004')
  @Roles(UserRoles.USER, UserRoles.DRIVER)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get active tax masters for public' })
  async findAllForPublic(@Query() query: QueryTaxMasterDto) {
    const result = await this.taxMasterService.findAllForPublic(query);
    return result;
  }

  @Get('stats')
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_004')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'tax_master')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get tax master statistics' })
  async getStats() {
    const stats = await this.taxMasterService.getStats();
    return { data: stats };
  }

  @Get(':id')
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_004')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'tax_master')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get tax master by ID' })
  async findOne(@Param('id') id: string) {
    const tax = await this.taxMasterService.findOne(id);
    return { data: tax };
  }


  @Patch(':id')
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_002')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'tax_master')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update tax master' })
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdateTaxMasterDto,
    @CurrentUser() user: IUser,
  ) {
    const tax = await this.taxMasterService.update(id, updateDto, user.id);
    return { data: { tax } };
  }

  @Patch('status/:id/:status')
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_002')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'tax_master')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update tax master status' })
  async status(
    @Param('id') id: string,
    @Param('status') status: DefaultStatus,
    @CurrentUser() user: IUser,
  ): Promise<{ data: any }> {
    const updatedTaxMaster = await this.taxMasterService.status(id, status, user?.id);
    return { data: updatedTaxMaster };
  }
}


