/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
    IsBoolean,
    IsDateString,
    IsEmail,
    IsOptional,
    IsString,
    IsUUID,
    MaxLength,
} from 'class-validator';
import { BaseDto } from '../../../shared/dto/base.dto';

export class CreateDriverDto extends BaseDto {
    @ApiProperty({ description: 'First name', maxLength: 100 })
    @IsString()
    @MaxLength(100)
    firstName: string;

    @ApiPropertyOptional({ description: 'Middle name', maxLength: 100 })
    @IsOptional()
    @IsString()
    @MaxLength(100)
    middleName: string;

    @ApiProperty({ description: 'Last name', maxLength: 100 })
    @IsString()
    @MaxLength(100)
    lastName: string;

    @ApiProperty({ description: 'Email address' })
    @IsEmail()
    @MaxLength(255)
    email: string;

    @ApiProperty({ description: 'Phone number', maxLength: 20 })
    @IsString()
    @MaxLength(20)
    phone: string;

    @ApiPropertyOptional({ description: 'Address' })
    @IsOptional()
    @IsString()
    address: string;

    @ApiPropertyOptional({ description: 'Pincode', maxLength: 10 })
    @IsOptional()
    @IsString()
    @MaxLength(10)
    pincode: string;

    @ApiPropertyOptional({ description: 'Profile picture URL' })
    @IsOptional()
    @IsString()
    @MaxLength(255)
    profilePicture: string;

    @ApiPropertyOptional({ description: 'Date of birth' })
    @IsOptional()
    @IsDateString()
    dateOfBirth: Date;

    @ApiProperty({ description: 'Terms accepted', default: false })
    @IsBoolean()
    termsAccepted: boolean;

    @ApiProperty({ description: 'Account ID' })
    @IsUUID()
    accountId: string;

    @ApiPropertyOptional({ description: 'State ID' })
    @IsOptional()
    @IsUUID()
    stateId: string;

    @ApiPropertyOptional({ description: 'City ID' })
    @IsOptional()
    @IsUUID()
    cityId: string;
}


