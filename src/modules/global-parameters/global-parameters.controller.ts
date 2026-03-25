/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Body, Controller, Get, Patch, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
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
import { UpdateGlobalParameterDto } from './dto/global-parameter.dto';
import { ToggleDto } from './dto/toggle.dto';
import { UpdateCurrencyDto, UpdateDistanceUnitDto, UpdateTemperatureUnitDto, UpdateTimezoneDto } from './dto/update-individual.dto';
import { GlobalParametersService } from './global-parameters.service';

@ApiTags('Global Parameters')
@Controller('global-parameters')
@UseGuards(JwtAuthGuard, RolesGuard)
export class GlobalParametersController {
  constructor(private readonly globalParametersService: GlobalParametersService) { }

  @Get()
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_004')
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.READ, 'system_setup')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get global parameters' })
  async getGlobalParameters() {
    const parameters = await this.globalParametersService.getGlobalParameters();
    return { data: parameters };
  }

  @Patch()
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_002')
  @Serialize(EmptyResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'system_setup')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update global parameters' })
  async updateGlobalParameters(
    @Body() updateDto: UpdateGlobalParameterDto,
    @CurrentUser() user: IUser,
  ): Promise<{ data: Record<string, never> }> {
    await this.globalParametersService.updateGlobalParameters(updateDto, user.id);
    return { data: {} };
  }

  @Patch('currency')
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_002')
  @Serialize(EmptyResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'system_setup')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update default currency' })
  async updateCurrency(@Body() dto: UpdateCurrencyDto): Promise<{ data: Record<string, never> }> {
    await this.globalParametersService.updateCurrency(dto.currency);
    return { data: {} };
  }

  @Patch('distance-unit')
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_002')
  @Serialize(EmptyResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'system_setup')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update distance unit' })
  async updateDistanceUnit(@Body() dto: UpdateDistanceUnitDto): Promise<{ data: Record<string, never> }> {
    await this.globalParametersService.updateDistanceUnit(dto.unit);
    return { data: {} };
  }

  @Patch('temperature-unit')
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_002')
  @Serialize(EmptyResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'system_setup')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update temperature unit' })
  async updateTemperatureUnit(@Body() dto: UpdateTemperatureUnitDto): Promise<{ data: Record<string, never> }> {
    await this.globalParametersService.updateTemperatureUnit(dto.unit);
    return { data: {} };
  }

  @Patch('timezone')
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_002')
  @Serialize(EmptyResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'system_setup')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update default timezone' })
  async updateTimezone(@Body() dto: UpdateTimezoneDto): Promise<{ data: Record<string, never> }> {
    await this.globalParametersService.updateTimezone(dto.timezone);
    return { data: {} };
  }
  @Patch('toggle/allow-ride-scheduling')
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_002')
  @Serialize(EmptyResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'system_setup')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Toggle allow ride scheduling' })
  async toggleAllowRideScheduling(
    @Body() toggleDto: ToggleDto,
    @CurrentUser() user: IUser,
  ): Promise<{ data: Record<string, never> }> {
    const updateDto = new UpdateGlobalParameterDto();
    updateDto.allowRideScheduling = toggleDto.value;
    await this.globalParametersService.updateGlobalParameters(updateDto, user.id);
    return { data: {} };
  }

  @Patch('toggle/allow-ride-sharing')
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_002')
  @Serialize(EmptyResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'system_setup')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Toggle allow ride sharing' })
  async toggleAllowRideSharing(
    @Body() toggleDto: ToggleDto,
    @CurrentUser() user: IUser,
  ): Promise<{ data: Record<string, never> }> {
    const updateDto = new UpdateGlobalParameterDto();
    updateDto.allowRideSharing = toggleDto.value;
    await this.globalParametersService.updateGlobalParameters(updateDto, user.id);
    return { data: {} };
  }

  @Patch('toggle/auto-approve-drivers')
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_002')
  @Serialize(EmptyResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'system_setup')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Toggle auto approve drivers' })
  async toggleAutoApproveDrivers(
    @Body() toggleDto: ToggleDto,
    @CurrentUser() user: IUser,
  ): Promise<{ data: Record<string, never> }> {
    const updateDto = new UpdateGlobalParameterDto();
    updateDto.autoApproveDrivers = toggleDto.value;
    await this.globalParametersService.updateGlobalParameters(updateDto, user.id);
    return { data: {} };
  }

  @Patch('toggle/require-background-check')
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_002')
  @Serialize(EmptyResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'system_setup')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Toggle require background check' })
  async toggleRequireBackgroundCheck(
    @Body() toggleDto: ToggleDto,
    @CurrentUser() user: IUser,
  ): Promise<{ data: Record<string, never> }> {
    const updateDto = new UpdateGlobalParameterDto();
    updateDto.requireBackgroundCheck = toggleDto.value;
    await this.globalParametersService.updateGlobalParameters(updateDto, user.id);
    return { data: {} };
  }

  @Patch('toggle/email-notifications')
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_002')
  @Serialize(EmptyResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'system_setup')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Toggle email notifications' })
  async toggleEmailNotifications(
    @Body() toggleDto: ToggleDto,
    @CurrentUser() user: IUser,
  ): Promise<{ data: Record<string, never> }> {
    const updateDto = new UpdateGlobalParameterDto();
    updateDto.emailNotifications = toggleDto.value;
    await this.globalParametersService.updateGlobalParameters(updateDto, user.id);
    return { data: {} };
  }

  @Patch('toggle/sms-notifications')
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_002')
  @Serialize(EmptyResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'system_setup')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Toggle SMS notifications' })
  async toggleSmsNotifications(
    @Body() toggleDto: ToggleDto,
    @CurrentUser() user: IUser,
  ): Promise<{ data: Record<string, never> }> {
    const updateDto = new UpdateGlobalParameterDto();
    updateDto.smsNotifications = toggleDto.value;
    await this.globalParametersService.updateGlobalParameters(updateDto, user.id);
    return { data: {} };
  }

  @Patch('toggle/push-notifications')
  @UseGuards(PermissionsGuard)
  @ResponseMessage('DATA_002')
  @Serialize(EmptyResponseDto)
  @Roles(UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF)
  @Permissions(PermissionType.UPDATE, 'system_setup')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Toggle push notifications' })
  async togglePushNotifications(
    @Body() toggleDto: ToggleDto,
    @CurrentUser() user: IUser,
  ): Promise<{ data: Record<string, never> }> {
    const updateDto = new UpdateGlobalParameterDto();
    updateDto.pushNotifications = toggleDto.value;
    await this.globalParametersService.updateGlobalParameters(updateDto, user.id);
    return { data: {} };
  }
}

