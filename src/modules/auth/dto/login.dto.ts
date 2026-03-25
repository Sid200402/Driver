/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class LoginWithPasswordDto {
  @ApiProperty({ description: 'User login ID', example: 'user123' })
  @IsString()
  @IsNotEmpty()
  loginId: string;

  @ApiProperty({ description: 'User password', example: 'password123' })
  @IsString()
  @IsNotEmpty()
  password: string;
}

export class LoginWithOTPDto {
  @ApiProperty({
    description: 'Phone number for login',
    example: '+1234567890',
  })
  @IsString()
  @IsNotEmpty()
  loginId: string;

  @ApiPropertyOptional({ description: 'Device ID for FCM notifications' })
  @IsOptional()
  @IsString()
  deviceId?: string;

  @ApiPropertyOptional({ description: 'FCM token for push notifications' })
  @IsOptional()
  @IsString()
  fcmToken?: string;
}

export class VerifyOTPDto {
  @ApiProperty({ description: 'Phone number', example: '+1234567890' })
  @IsString()
  @IsNotEmpty()
  loginId: string;

  @ApiProperty({ description: 'OTP code', example: '123456' })
  @IsString()
  @IsNotEmpty()
  otp: string;

  @ApiPropertyOptional({ description: 'Device ID for FCM notifications' })
  @IsOptional()
  @IsString()
  deviceId?: string;

  @ApiPropertyOptional({ description: 'FCM token for push notifications' })
  @IsOptional()
  @IsString()
  fcmToken?: string;
}

export class LoginWithFacebookDto {
  @ApiProperty({
    description: 'Facebook access token',
    example: 'EAABwzLixnjYBO...',
  })
  @IsString()
  @IsNotEmpty()
  accessToken: string;

  @ApiPropertyOptional({
    description: 'User name from Facebook',
    example: 'John Doe',
  })
  @IsString()
  @IsOptional()
  name: string;

  @ApiPropertyOptional({
    description: 'User email from Facebook',
    example: 'john@example.com',
  })
  @IsString()
  @IsOptional()
  email: string;

  @ApiPropertyOptional({ description: 'Device ID for FCM notifications' })
  @IsOptional()
  @IsString()
  deviceId?: string;

  @ApiPropertyOptional({ description: 'FCM token for push notifications' })
  @IsOptional()
  @IsString()
  fcmToken?: string;
}

export class LoginWithGoogleDto {
  @ApiProperty({
    description: 'Google ID token',
    example: 'eyJhbGciOiJSUzI1NiIs...',
  })
  @IsString()
  @IsNotEmpty()
  idToken: string;

  @ApiPropertyOptional({
    description: 'User name from Google',
    example: 'John Doe',
  })
  @IsString()
  @IsOptional()
  name: string;

  @ApiPropertyOptional({
    description: 'User email from Google',
    example: 'john@example.com',
  })
  @IsString()
  @IsOptional()
  email: string;

  @ApiPropertyOptional({ description: 'Device ID for FCM notifications' })
  @IsOptional()
  @IsString()
  deviceId?: string;

  @ApiPropertyOptional({ description: 'FCM token for push notifications' })
  @IsOptional()
  @IsString()
  fcmToken?: string;
}


