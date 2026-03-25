/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { PaginatedResult } from '../../../core/interfaces/paginated-result.interface';
import { RegistrationStep } from '../../../shared/enums/registration-step.enum';
import { DriverBasicProfileDto, DriverAddressDto, DriverExperienceDto, DriverSelfieDto } from '../../auth/dto/driver-registration-steps.dto';
import { UploadDocumentDto } from '../dto/upload-document.dto';
import { QueryDriverDto } from '../dto/query-driver.dto';
import { Driver } from '../entities/driver.entity';
import { DriverDocument } from '../entities/driver-document.entity';

export interface IDriversService {
  uploadDocument(accountId: string, uploadDto: UploadDocumentDto): Promise<{ progress: number }>;
  getDriverProfile(accountId: string): Promise<any>;
  getDriverDocuments(accountId: string): Promise<DriverDocument[]>;
  reuploadDocument(accountId: string, documentId: string, frontImageUrl: string, backImageUrl: string): Promise<void>;
  getDriverStats(accountId: string): Promise<any>;
  getApplicationStatus(accountId: string): Promise<any>;
  submitApplication(accountId: string): Promise<void>;
  updateBasicProfile(accountId: string, profileDto: DriverBasicProfileDto): Promise<{ registrationStep: RegistrationStep; progress: number }>;
  updateAddress(accountId: string, addressDto: DriverAddressDto): Promise<{ registrationStep: RegistrationStep; progress: number }>;
  updateExperience(accountId: string, experienceDto: DriverExperienceDto): Promise<{ registrationStep: RegistrationStep; progress: number }>;
  updateSelfie(accountId: string, selfieDto: DriverSelfieDto): Promise<{ registrationStep: RegistrationStep; progress: number }>;
  getRegistrationProgress(accountId: string): Promise<any>;
  updateDriverLocation(accountId: string, latitude: number, longitude: number): Promise<void>;
  findAll(query: QueryDriverDto): Promise<PaginatedResult<Driver>>;
  findOne(id: string): Promise<Driver>;
}
