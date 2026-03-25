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
} from '@nestjs/common';
import {
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ResponseMessage } from '../../core/decorators/response-message.decorator';
import { DefaultStatus } from '../../shared/enums/status.enum';
import {
  CountryListResponseDto,
  CountryResponseDto,
} from './dto/country-response.dto';
import { CreateCountryDto } from './dto/create-country.dto';
import { QueryCountryDto } from './dto/query-country.dto';
import { UpdateCountryDto } from './dto/update-country.dto';
import { Country } from './entities/country.entity';
import type { ICountryService } from './interfaces/country-service.interface';

@ApiTags('Countries')
@Controller('countries')
export class CountryController {
  constructor(
    @Inject('ICountryService') private readonly countryService: ICountryService,
  ) {}

  @Post()
  @ResponseMessage('DATA_001')
  @ApiOperation({ summary: 'Create new country' })
  create(@Body() createCountryDto: CreateCountryDto): Promise<Country> {
    return this.countryService.create(createCountryDto);
  }

  @Get()
  @ResponseMessage('DATA_004')
  @ApiOperation({ summary: 'Get all countries' })
  async findAll(@Query() query: QueryCountryDto) {
    const result = await this.countryService.findAll(query);
    return { result: result.data, count: result.total };
  }

  @Patch(':id')
  @ResponseMessage('DATA_002')
  @ApiOperation({ summary: 'Update country' })
  async update(
    @Param('id') id: string,
    @Body() updateCountryDto: UpdateCountryDto,
  ): Promise<{ data: Record<string, never> }> {
    await this.countryService.update(id, updateCountryDto);
    return { data: {} };
  }

  @Patch(':id/:status')
  @ResponseMessage('DATA_002')
  @ApiOperation({ summary: 'Update country status' })
  async status(
    @Param('id') id: string,
    @Param('status') status: DefaultStatus,
  ): Promise<{ data: Record<string, never> }> {
    await this.countryService.status(id, status, 'system');
    return { data: {} };
  }

  @Delete(':id')
  @ResponseMessage('DATA_002')
  @ApiOperation({ summary: 'Delete country' })
  async delete(@Param('id') id: string): Promise<{ data: Record<string, never> }> {
    await this.countryService.status(id, DefaultStatus.DELETED, 'system');
    return { data: {} };
  }
}


