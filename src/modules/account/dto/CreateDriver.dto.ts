/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty } from '@nestjs/swagger';
import {
    IsNotEmpty,
    IsString,
    IsOptional,
    IsDateString,
    IsEnum,
    IsUUID,
    IsBoolean,
    MinLength,
    IsEmail,
} from 'class-validator';
import { DriverActiveStatus } from '../../../shared/enums/driver-active-status.enum';

export class CreateDriverDto {
    @ApiProperty({ description: 'Phone number (used as login ID)' })
    @IsNotEmpty()
    @IsString()
    phone: string;

    @ApiProperty({ description: 'Password (minimum 6 characters)' })
    @IsNotEmpty()
    @IsString()
    @MinLength(6)
    password: string;

    @ApiProperty({ description: 'Email address', required: false })
    @IsOptional()
    @IsEmail()
    email: string;

    @ApiProperty({ description: ' name' })
    @IsNotEmpty()
    @IsString()
    name: string;

    @ApiProperty({ description: 'Profile picture URL', required: false })
    @IsOptional()
    @IsString()
    profilePicture: string;

    @ApiProperty({ description: 'Address', required: false })
    @IsOptional()
    @IsString()
    address: string;

    @ApiProperty({ description: 'Pincode ID', required: false })
    @IsOptional()
    @IsUUID()
    pincodeId: string;

    @ApiProperty({ description: 'Date of birth', required: false })
    @IsOptional()
    @IsDateString()
    dateOfBirth: string;

    @ApiProperty({
        description: 'Driver active status',
        enum: DriverActiveStatus,
        required: false,
    })
    @IsOptional()
    @IsEnum(DriverActiveStatus)
    activeStatus: DriverActiveStatus;

    @ApiProperty({ description: 'State ID', required: false })
    @IsOptional()
    @IsUUID()
    stateId: string;

    @ApiProperty({ description: 'City ID', required: false })
    @IsOptional()
    @IsUUID()
    cityId: string;

    @ApiProperty({ description: 'Terms accepted', required: false })
    @IsOptional()
    @IsBoolean()
    termsAccepted: boolean;

    @IsOptional()
    createdBy: string;
}
