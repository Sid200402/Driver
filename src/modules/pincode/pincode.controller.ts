/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Query,
  UseGuards,
  Req,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import type { FastifyRequest } from 'fastify';
import { PincodeService } from './pincode.service';
import { CreatePincodeDto } from './dto/create-pincode.dto';
import { UpdatePincodeDto } from './dto/update-pincode.dto';
import { QueryPincodeDto } from './dto/query-pincode.dto';
import { ImportCsvDto } from './dto/import-csv.dto';
import { JwtAuthGuard } from '../../core/guards/jwt-auth.guard';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { ResponseMessage } from '../../core/decorators/response-message.decorator';
import { DefaultStatus } from '../../shared/enums/status.enum';
import type { IUser } from '../../core/interfaces/user.interface';

@ApiTags('Pincodes')
@Controller('pincodes')
export class PincodeController {
  constructor(private readonly pincodeService: PincodeService) {}

  @Post('import')
  @UseGuards(JwtAuthGuard)
  @ResponseMessage('DATA_001')
  @ApiBearerAuth()
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Import pincodes from CSV file' })
  async importCsv(@Req() request: FastifyRequest, @CurrentUser() user: IUser) {
    const data = await request.file();
    if (!data) {
      throw new Error('No file uploaded');
    }
    
    const buffer = await data.toBuffer();
    const file = {
      buffer,
      originalname: data.filename,
      mimetype: data.mimetype,
    };
    
    return this.pincodeService.importFromCsv(file, user.id);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @ResponseMessage('DATA_001')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create pincode' })
  create(@Body() createPincodeDto: CreatePincodeDto, @CurrentUser() user: IUser) {
    return this.pincodeService.create(createPincodeDto, user.id);
  }

  @Get()
  @ResponseMessage('DATA_004')
  @ApiOperation({ summary: 'Get all pincodes' })
  findAll(@Query() query: QueryPincodeDto) {
    return this.pincodeService.findAll(query);
  }

  @Get('search/:pincode')
  @ResponseMessage('DATA_004')
  @ApiOperation({ summary: 'Find pincode by pincode number' })
  findByPincode(@Param('pincode') pincode: string) {
    return this.pincodeService.findByPincode(pincode);
  }

  @Get(':id')
  @ResponseMessage('DATA_004')
  @ApiOperation({ summary: 'Get pincode by ID' })
  findOne(@Param('id') id: string) {
    return this.pincodeService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ResponseMessage('DATA_002')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update pincode' })
  update(@Param('id') id: string, @Body() updatePincodeDto: UpdatePincodeDto, @CurrentUser() user: IUser) {
    return this.pincodeService.update(id, updatePincodeDto, user.id);
  }

  @Patch(':id/status')
  @UseGuards(JwtAuthGuard)
  @ResponseMessage('DATA_002')
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update pincode status' })
  updateStatus(@Param('id') id: string, @Body() body: { status: DefaultStatus }, @CurrentUser() user: IUser) {
    return this.pincodeService.status(id, body.status, user.id);
  }
}
