/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import {
  IsOptional,
  IsString,
  IsUrl,
  Length,
} from 'class-validator';

export class UpdateSystemSettingDto {
  // Site Information
  @IsString({ message: 'Site title must be a string' })
  @IsOptional()
  @Length(1, 100, { message: 'Site title must be between 1 and 100 characters' })
  siteTitle: string;

  @IsString({ message: 'Site tagline must be a string' })
  @IsOptional()
  @Length(1, 200, { message: 'Site tagline must be between 1 and 200 characters' })
  siteTagline: string;

  @IsString({ message: 'Site description must be a string' })
  @IsOptional()
  siteDescription: string;

  @IsString({ message: 'Logo light must be a string' })
  @IsOptional()
  logoLight: string;

  @IsString({ message: 'Logo dark must be a string' })
  @IsOptional()
  logoDark: string;

  @IsString({ message: 'Favicon must be a string' })
  @IsOptional()
  favicon: string;

  @IsString({ message: 'Default language must be a string' })
  @IsOptional()
  @Length(1, 50, { message: 'Default language must be between 1 and 50 characters' })
  defaultLanguage: string;

  // Contact Information
  @IsString({ message: 'Support email must be a string' })
  @IsOptional()
  supportEmail: string;

  @IsString({ message: 'Support phone must be a string' })
  @IsOptional()
  @Length(1, 20, { message: 'Support phone must be between 1 and 20 characters' })
  supportPhone: string;

  @IsString({ message: 'Company name must be a string' })
  @IsOptional()
  @Length(1, 100, { message: 'Company name must be between 1 and 100 characters' })
  companyName: string;

  @IsString({ message: 'Company website must be a string' })
  @IsOptional()
  @IsUrl({}, { message: 'Company website must be a valid URL' })
  companyWebsite: string;

  @IsString({ message: 'Company address must be a string' })
  @IsOptional()
  companyAddress: string;

  // Social Media Links
  @IsString({ message: 'Facebook URL must be a string' })
  @IsOptional()
  @IsUrl({}, { message: 'Facebook URL must be a valid URL' })
  facebookUrl: string;

  @IsString({ message: 'Twitter URL must be a string' })
  @IsOptional()
  @IsUrl({}, { message: 'Twitter URL must be a valid URL' })
  twitterUrl: string;

  @IsString({ message: 'Instagram URL must be a string' })
  @IsOptional()
  @IsUrl({}, { message: 'Instagram URL must be a valid URL' })
  instagramUrl: string;

  @IsString({ message: 'LinkedIn URL must be a string' })
  @IsOptional()
  @IsUrl({}, { message: 'LinkedIn URL must be a valid URL' })
  linkedinUrl: string;

  @IsString({ message: 'Updated by must be a string' })
  @IsOptional()
  updatedBy: string;
}

