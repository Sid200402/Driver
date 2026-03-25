/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { HttpStatus, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Ride } from '../rides/entities/ride.entity';
import { RideRating } from '../ride-ratings/entities/ride-rating.entity';
import { RideStatus } from '../../shared/enums/ride-status.enum';
import { CacheService } from '../../core/services/cache.service';
import { QueryBuilderService, QueryConfig } from '../../core/services/query-builder.service';
import { PaginatedResult } from '../../core/interfaces/paginated-result.interface';
import { MESSAGE_CODES } from '../../shared/constants/message-codes';
import { MessageType } from '../../shared/enums/message-type.enum';
import { DocumentVerificationStatus } from '../../shared/enums/document-verification-status.enum';
import { CustomException } from '../../shared/exceptions/custom.exception';
import { Driver } from './entities/driver.entity';
import { DriverDocument } from './entities/driver-document.entity';
import { DriverLocation } from '../driver-locations/entities/driver-location.entity';
import { DriverLicense } from './entities/driver-license.entity';
import { DriverService } from './entities/driver-service.entity';
import { UploadDocumentDto } from './dto/upload-document.dto';
import { QueryDriverDto } from './dto/query-driver.dto';
import { ApplicationMonitoring } from '../application-monitoring/entities/application-monitoring.entity';
import { ApplicationStatus } from '../../shared/enums/application-status.enum';
import { RegistrationStep } from '../../shared/enums/registration-step.enum';
import { DriverBasicProfileDto, DriverAddressDto, DriverExperienceDto, DriverSelfieDto } from '../auth/dto/driver-registration-steps.dto';
import { Account } from '../account/entities/account.entity';
import { IDriversService } from './interfaces/drivers-service.interface';
import { AdminDocumentsQueryDto } from './dto/admin-documents-query.dto';
import { RegistrationProgressResponseDto } from './dto/registration-progress-response.dto';
import { AddDriverServiceDto } from './dto/add-driver-service.dto';
import { NotificationsService } from '../notifications/notifications.service';
import { EmailService } from '../email/email.service';
import { UserRoles } from '../../shared/enums/accouts.enum';
import { NotificationType, NotificationCategory, NotificationPriority } from '../../shared/enums/notification.enum';
import { EmailTemplateType } from '../../shared/enums/email.enum';

@Injectable()
export class DriversService implements IDriversService {
  private readonly queryConfig: QueryConfig<Driver> = {
    alias: 'driver',
    searchFields: ['name', 'address', 'authorizationCategory'],
    sortableFields: ['name', 'rating', 'totalRides', 'createdAt', 'updatedAt'],
    defaultSortField: 'createdAt',
    joins: [
      { relation: 'driver.account', alias: 'account', type: 'left' },
      { relation: 'driver.city', alias: 'city', type: 'left' },
      { relation: 'driver.state', alias: 'state', type: 'left' },
    ],
    customFilters: (qb, query: QueryDriverDto) => {
      if (query.name) {
        qb.andWhere('driver.name LIKE :name', { name: `%${query.name}%` });
      }
      if (query.activeStatus) {
        qb.andWhere('driver.activeStatus = :activeStatus', { activeStatus: query.activeStatus });
      }
      if (query.cityId) {
        qb.andWhere('driver.cityId = :cityId', { cityId: query.cityId });
      }
      if (query.stateId) {
        qb.andWhere('driver.stateId = :stateId', { stateId: query.stateId });
      }
      if (query.isVerified !== undefined) {
        qb.andWhere('driver.isVerified = :isVerified', { isVerified: query.isVerified });
      }
    },
  };

  constructor(
    @InjectRepository(Driver)
    private readonly driverRepository: Repository<Driver>,
    @InjectRepository(DriverDocument)
    private readonly driverDocumentRepository: Repository<DriverDocument>,
    @InjectRepository(DriverLocation)
    private readonly driverLocationRepository: Repository<DriverLocation>,
    @InjectRepository(DriverLicense)
    private readonly driverLicenseRepository: Repository<DriverLicense>,
    @InjectRepository(DriverService)
    private readonly driverServiceRepository: Repository<DriverService>,
    @InjectRepository(ApplicationMonitoring)
    private readonly applicationRepository: Repository<ApplicationMonitoring>,
    @InjectRepository(Account)
    private readonly accountRepo: Repository<Account>,
    @InjectRepository(Ride)
    private readonly rideRepository: Repository<Ride>,
    @InjectRepository(RideRating)
    private readonly rideRatingRepository: Repository<RideRating>,
    private readonly cacheService: CacheService,
    private readonly queryBuilderService: QueryBuilderService,
    private readonly notificationsService: NotificationsService,
    private readonly emailService: EmailService,
  ) { }

  async findAll(query: QueryDriverDto): Promise<PaginatedResult<Driver>> {
    const cacheKey = `drivers:${JSON.stringify(query)}`;
    const cached = await this.cacheService.get<PaginatedResult<Driver>>(cacheKey);

    if (cached) {
      return cached;
    }

    const { offset = 0, limit = 10 } = query;
    const queryBuilder = this.queryBuilderService.buildQuery(
      this.driverRepository,
      query,
      this.queryConfig,
    );

    const result = await this.queryBuilderService.paginate(queryBuilder, offset, limit);
    this.cacheService.set(cacheKey, result, 300).catch(err => console.error('Cache set failed:', err));

    return result;
  }

  async findOne(id: string): Promise<Driver> {
    const cacheKey = `driver:${id}`;
    const cached = await this.cacheService.get<Driver>(cacheKey);
    if (cached) {
      return cached;
    }

    const driver = await this.driverRepository.findOne({
      where: { id },
      relations: ['account', 'city', 'state', 'pincode']
    });

    if (!driver) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    await this.cacheService.set(cacheKey, driver, 300);
    return driver;
  }

  async uploadDocument(accountId: string, uploadDto: UploadDocumentDto): Promise<{ progress: number }> {
    const driver = await this.driverRepository.findOne({ where: { accountId } });

    if (!driver) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    const document = this.driverDocumentRepository.create({
      driverId: driver.id,
      documentType: uploadDto.documentType,
      frontImageUrl: uploadDto.frontImageUrl,
      backImageUrl: uploadDto.backImageUrl,
      verificationStatus: DocumentVerificationStatus.PENDING,
      createdBy: accountId,
    });

    await this.driverDocumentRepository.save(document);
    this.clearDriverCache(accountId).catch(err => console.error('Cache clear failed:', err));
    const progress = await this.calculateProgress(accountId);

    return { progress };
  }

  async getDriverProfile(accountId: string): Promise<any> {
    const cacheKey = `driver:profile:${accountId}`;
    let driver = await this.cacheService.get<any>(cacheKey);

    if (!driver) {
      driver = await this.driverRepository
        .createQueryBuilder('driver')
        .leftJoinAndSelect('driver.account', 'account')
        .leftJoinAndSelect('driver.state', 'state')
        .leftJoinAndSelect('driver.city', 'city')
        .leftJoinAndSelect('driver.pincode', 'pincode')
        .leftJoinAndSelect('driver.documents', 'documents')
        .where('driver.accountId = :accountId', { accountId })
        .getOne();

      if (!driver) {
        throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
      }

      await this.cacheService.set(cacheKey, driver, 300);
    }

    return driver;
  }

  async getDriverDocuments(accountId: string): Promise<DriverDocument[]> {
    const driver = await this.driverRepository.findOne({ where: { accountId } });

    if (!driver) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    return this.driverDocumentRepository.find({
      where: { driverId: driver.id },
      order: { createdAt: 'DESC' }
    });
  }

  async canReceiveNewBookings(driverAccountId: string): Promise<boolean> {
    const activeRide = await this.rideRepository.findOne({
      where: {
        driverAccountId,
        status: RideStatus.IN_PROGRESS,
      },
      select: ['scheduledAt', 'hours', 'days'],
    });

    if (!activeRide) return true;

    const totalMinutes = (activeRide.days || 0) * 24 * 60 + (activeRide.hours || 0) * 60;
    const rideEndTime = new Date(activeRide.scheduledAt).getTime() + totalMinutes * 60 * 1000;
    const timeRemaining = rideEndTime - Date.now();
    const minutesRemaining = timeRemaining / (60 * 1000);

    return minutesRemaining <= 30;
  }

  async reuploadDocument(accountId: string, documentId: string, frontImageUrl: string, backImageUrl: string): Promise<void> {
    const driver = await this.driverRepository.findOne({ where: { accountId } });
    if (!driver) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    const document = await this.driverDocumentRepository.findOne({
      where: { id: documentId, driverId: driver.id }
    });

    if (!document) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    const application = await this.applicationRepository.findOne({
      where: { driverId: driver.id },
      order: { createdAt: 'DESC' }
    });

    // Allow reupload only if document is rejected
    if (document.verificationStatus !== DocumentVerificationStatus.REJECTED) {
      throw new CustomException(
        { code: 'DOCUMENT_NOT_REJECTED', message: 'Can only reupload rejected documents.' },
        MessageType.ERROR,
        HttpStatus.BAD_REQUEST
      );
    }

    // Update document
    document.frontImageUrl = frontImageUrl;
    document.backImageUrl = backImageUrl;
    document.verificationStatus = DocumentVerificationStatus.PENDING;
    document.rejectionReason = null as any;
    document.verifiedBy = null as any;
    document.verifiedAt = null as any;

    await this.driverDocumentRepository.save(document);

    // If application was rejected due to documents, change status back to UNDER_REVIEW
    if (application && application.status === ApplicationStatus.REJECTED) {
      application.status = ApplicationStatus.UNDER_REVIEW;
      application.documentsRejectionReason = null;
      await this.applicationRepository.save(application);
    }

    await this.clearAllRelatedCaches(accountId, driver.id, application?.id);
  }

  async getDriverStats(accountId: string): Promise<any> {
    const driver = await this.driverRepository.findOne({ where: { accountId } });

    if (!driver) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    const [totalDocuments, verifiedDocuments] = await Promise.all([
      this.driverDocumentRepository.count({ where: { driverId: driver.id } }),
      this.driverDocumentRepository.count({ where: { driverId: driver.id, verificationStatus: DocumentVerificationStatus.APPROVED } })
    ]);

    return {
      profile: {
        rating: driver.rating,
        totalRides: driver.totalRides,
        isVerified: driver.isVerified,
        activeStatus: driver.activeStatus
      },
      documents: {
        total: totalDocuments,
        verified: verifiedDocuments,
        pending: totalDocuments - verifiedDocuments
      }
    };
  }

  async getApplicationStatus(accountId: string): Promise<any> {
    const driver = await this.driverRepository.findOne({
      where: { accountId },
      relations: ['account']
    });

    if (!driver) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    const application = await this.applicationRepository.findOne({
      where: { driverId: driver.id },
      order: { createdAt: 'DESC' }
    });

    const documents = await this.driverDocumentRepository.find({ where: { driverId: driver.id } });
    const totalDocuments = documents.length;
    const verifiedDocuments = documents.filter(d => d.verificationStatus === DocumentVerificationStatus.APPROVED).length;
    const pendingDocuments = documents.filter(d => d.verificationStatus === DocumentVerificationStatus.PENDING).length;

    return {
      applicationStatus: application?.status || ApplicationStatus.PENDING,
      applicationRemarks: application?.remarks || null,
      reviewedAt: application?.reviewedAt || null,
      reviewedBy: application?.reviewedBy || null,
      isVerified: driver.isVerified,
      accountStatus: driver.account?.status,
      canSubmit: totalDocuments >= 3 && application?.status === ApplicationStatus.PENDING,
      documents: {
        total: totalDocuments,
        verified: verifiedDocuments,
        pending: pendingDocuments,
        required: 3,
        hasDrivingLicense: documents.some(d => d.documentType === 'DRIVING_LICENSE')
      },
      nextSteps: this.getNextSteps(application?.status, totalDocuments, driver.isVerified)
    };
  }

  async submitApplication(accountId: string): Promise<void> {
    try {
      const driver = await this.driverRepository.findOne({ where: { accountId } });

      if (!driver) {
        throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
      }

      const application = await this.applicationRepository.findOne({
        where: { driverId: driver.id },
        order: { createdAt: 'DESC' }
      });

      if (!application) {
        throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
      }

      if (application.status === ApplicationStatus.UNDER_REVIEW) {
        throw new CustomException(
          { code: 'ALREADY_SUBMITTED', message: 'Application has already been submitted and is under review.' },
          MessageType.ERROR,
          HttpStatus.CONFLICT
        );
      }

      if (application.status === ApplicationStatus.APPROVED) {
        throw new CustomException(
          { code: 'ALREADY_APPROVED', message: 'Application has already been approved.' },
          MessageType.ERROR,
          HttpStatus.CONFLICT
        );
      }

      if (application.status !== ApplicationStatus.PENDING && application.status !== ApplicationStatus.REJECTED) {
        throw new CustomException(MESSAGE_CODES.CONFLICT, MessageType.ERROR, HttpStatus.CONFLICT);
      }

      if (!application.agreementAccepted) {
        throw new CustomException(
          { code: 'AGREEMENT_NOT_ACCEPTED', message: 'You must accept the driver agreement before submitting your application.' },
          MessageType.ERROR,
          HttpStatus.BAD_REQUEST
        );
      }

      const driverServicesCount = await this.driverServiceRepository.count({ where: { driverId: driver.id } });
      if (driverServicesCount === 0) {
        throw new CustomException(
          { code: 'VALIDATION_ERROR', message: 'Cannot submit application. Please add your service preferences (service types, transmissions, vehicle types).' },
          MessageType.ERROR,
          HttpStatus.BAD_REQUEST,
        );
      }

      const documents = await this.driverDocumentRepository.find({ where: { driverId: driver.id } });
      const documentCount = documents.length;
      const hasDrivingLicense = documents.some(doc => doc.documentType === 'DRIVING_LICENSE');

      if (documentCount < 3) {
        throw new CustomException(
          { code: 'VALIDATION_ERROR', message: `Cannot submit application. You have uploaded ${documentCount} document(s), but at least 3 are required.` },
          MessageType.ERROR,
          HttpStatus.BAD_REQUEST,
        );
      }

      if (!hasDrivingLicense) {
        throw new CustomException(
          { code: 'VALIDATION_ERROR', message: 'Cannot submit application. Driving License document is mandatory.' },
          MessageType.ERROR,
          HttpStatus.BAD_REQUEST,
        );
      }

      application.status = ApplicationStatus.UNDER_REVIEW;
      application.registrationStep= RegistrationStep.SUBMITTED;
      application.submittedAt = new Date();
      await this.applicationRepository.save(application);

      // Get admin accounts
      const admins = await this.accountRepo.find({ where: { roles: UserRoles.ADMIN } });
      const adminIds = admins.map(admin => admin.id);

      // Send notification to admins
      if (adminIds.length > 0) {
        await this.notificationsService.create({
          title: 'New Driver Application',
          message: `${driver.name} has submitted a driver application for review`,
          body: `Driver ${driver.name} has submitted their application. Please review the documents and approve or reject.`,
          type: NotificationType.PUSH,
          category: NotificationCategory.ALERT,
          priority: NotificationPriority.HIGH,
          userIds: adminIds,
        });
      }

      this.notificationsService.create({
        title: 'Driver Application Submitted',
        message: `Your application has been submitted successfully.`,
        body: `Thank you for submitting your driver application. We will review it shortly.`,
        type: NotificationType.PUSH,
        category: NotificationCategory.SYSTEM,
        priority: NotificationPriority.LOW,
        userIds: [accountId],
      });

      const account = await this.accountRepo.findOne({ where: { id: accountId } });
      if (account?.email) {
        this.emailService.sendTemplateEmail(
          EmailTemplateType.DRIVER_APPLICATION_SUBMITTED,
          account.email,
          { 
            drivername: driver.name,
            applicationid: application.id
          }
        );
      }
    } catch (error) {
      if (error instanceof CustomException) throw error;
      throw new CustomException(MESSAGE_CODES.INTERNAL_ERROR, MessageType.ERROR, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  async updateBasicProfile(accountId: string, profileDto: DriverBasicProfileDto): Promise<{ registrationStep: RegistrationStep; progress: number }> {
    const driver = await this.driverRepository.findOne({ where: { accountId } });
  
    const account = await this.accountRepo.findOne({ where: { id: accountId } });

    if (!account || !driver) {

      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    const application = await this.applicationRepository.findOne({ where: { driverId: driver.id }, order: { createdAt: 'DESC' } });

    if (application?.status === ApplicationStatus.UNDER_REVIEW) {
      throw new CustomException(
        { code: 'APPLICATION_UNDER_REVIEW', message: 'Cannot update profile while application is under verification.' },
        MessageType.ERROR,
        HttpStatus.FORBIDDEN
      );
    }
    if (account.email !== profileDto.email) {
      const existingEmailAccount = await this.accountRepo.findOne({ 
        where: { email: profileDto.email },
        select: ['id', 'email']
      });    
      if (existingEmailAccount && existingEmailAccount.id !== accountId) {
        throw new CustomException(
          { code: 'EMAIL_ALREADY_EXISTS', message: 'Email is already registered' },
          MessageType.ERROR,
          HttpStatus.CONFLICT
        );
      }
    }

    account.email = profileDto.email;
    driver.name = profileDto.name;
    driver.gender = profileDto.gender;
    driver.dateOfBirth = new Date(profileDto.dateOfBirth);
    await this.driverRepository.save(driver);
    await this.accountRepo.save(account);
    await this.updateRegistrationStep(accountId, RegistrationStep.BASIC_PROFILE);
    if (application && application.status === ApplicationStatus.REJECTED && application.basicDetailsApproved === false) {
      application.status = ApplicationStatus.UNDER_REVIEW;
      application.basicDetailsRejectionReason = null;
      await this.applicationRepository.save(application);
    }
    this.clearDriverCache(accountId).catch(err => console.error('Cache clear failed:', err));
    const progress = await this.calculateProgress(accountId);
    return { registrationStep: RegistrationStep.BASIC_PROFILE, progress };
  }

  async updateAddress(accountId: string, addressDto: DriverAddressDto): Promise<{ registrationStep: RegistrationStep; progress: number }> {
    const driver = await this.driverRepository.findOne({ where: { accountId } });
    if (!driver) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    const application = await this.applicationRepository.findOne({ where: { driverId: driver.id }, order: { createdAt: 'DESC' } });
    if (application?.status === ApplicationStatus.UNDER_REVIEW) {
      throw new CustomException(
        { code: 'APPLICATION_UNDER_REVIEW', message: 'Cannot update address while application is under verification.' },
        MessageType.ERROR,
        HttpStatus.FORBIDDEN
      );
    }

    driver.address = addressDto.address;
    driver.pincodeId = addressDto.pincodeId || null;
    driver.stateId = addressDto.stateId || null;
    driver.cityId = addressDto.cityId || null;

    await this.driverRepository.save(driver);
    await this.updateRegistrationStep(accountId, RegistrationStep.ADDRESS_DETAILS);

    if (application && application.status === ApplicationStatus.REJECTED && application.addressApproved === false) {
      application.status = ApplicationStatus.UNDER_REVIEW;
      application.addressRejectionReason = null;
      await this.applicationRepository.save(application);
    }

    this.clearDriverCache(accountId).catch(err => console.error('Cache clear failed:', err));
    const progress = await this.calculateProgress(accountId);

    return { registrationStep: RegistrationStep.ADDRESS_DETAILS, progress };
  }

  async updateExperience(accountId: string, experienceDto: DriverExperienceDto): Promise<{ registrationStep: RegistrationStep; progress: number }> {
    const driver = await this.driverRepository.findOne({ where: { accountId } });
    if (!driver) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    const application = await this.applicationRepository.findOne({ where: { driverId: driver.id }, order: { createdAt: 'DESC' } });
    if (application?.status === ApplicationStatus.UNDER_REVIEW) {
      throw new CustomException(
        { code: 'APPLICATION_UNDER_REVIEW', message: 'Cannot update experience while application is under verification.' },
        MessageType.ERROR,
        HttpStatus.FORBIDDEN
      );
    }

    let license = await this.driverLicenseRepository.findOne({ where: { driverId: driver.id } });

    if (license) {
      license.drivingLicNo = experienceDto.drivingLicNo;
      license.yearOfReg = experienceDto.yearOfReg;
      license.stateOfAuthorityId = experienceDto.stateOfAuthorityId;
      license.vehicleTypeId = experienceDto.vehicleTypeId;
      license.transmissionTypeId = experienceDto.transmissionTypeId;
      license.updatedBy = accountId;
    } else {
      license = this.driverLicenseRepository.create({
        driverId: driver.id,
        drivingLicNo: experienceDto.drivingLicNo,
        yearOfReg: experienceDto.yearOfReg,
        stateOfAuthorityId: experienceDto.stateOfAuthorityId,
        vehicleTypeId: experienceDto.vehicleTypeId,
        transmissionTypeId: experienceDto.transmissionTypeId,
        createdBy: accountId,
      });
    }

    await this.driverLicenseRepository.save(license);
    await this.updateRegistrationStep(accountId, RegistrationStep.EXPERIENCE_INFO);

    if (application && application.status === ApplicationStatus.REJECTED && application.experienceLicenseApproved === false) {
      application.status = ApplicationStatus.UNDER_REVIEW;
      application.experienceLicenseRejectionReason = null;
      await this.applicationRepository.save(application);
    }

    this.clearDriverCache(accountId).catch(err => console.error('Cache clear failed:', err));
    const progress = await this.calculateProgress(accountId);

    return { registrationStep: RegistrationStep.EXPERIENCE_INFO, progress };
  }

  async addDriverServices(accountId: string, serviceDto: AddDriverServiceDto): Promise<{ registrationStep: RegistrationStep; progress: number }> {
    const driver = await this.driverRepository.findOne({ where: { accountId } });
    if (!driver) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    const application = await this.applicationRepository.findOne({ where: { driverId: driver.id }, order: { createdAt: 'DESC' } });
    if (application?.status === ApplicationStatus.UNDER_REVIEW) {
      throw new CustomException(
        { code: 'APPLICATION_UNDER_REVIEW', message: 'Cannot update services while application is under verification.' },
        MessageType.ERROR,
        HttpStatus.FORBIDDEN
      );
    }

    await this.driverServiceRepository.delete({ driverId: driver.id });

    const services: DriverService[] = [];
    for (const serviceTypeId of serviceDto.serviceTypeIds) {
      for (const transmissionTypeId of serviceDto.transmissionTypeIds) {
        for (const vehicleTypeId of serviceDto.vehicleTypeIds) {
          services.push(this.driverServiceRepository.create({
            driverId: driver.id,
            serviceTypeId,
            transmissionTypeId,
            vehicleTypeId,
            createdBy: accountId,
          }));
        }
      }
    }

    await this.driverServiceRepository.save(services);
    await this.updateRegistrationStep(accountId, RegistrationStep.DRIVER_SERVICES);
    this.clearDriverCache(accountId).catch(err => console.error('Cache clear failed:', err));
    const progress = await this.calculateProgress(accountId);

    return { registrationStep: RegistrationStep.DRIVER_SERVICES, progress };
  }

  async updateDriverServices(accountId: string, serviceDto: { serviceTypeIds: string[]; transmissionTypeIds: string[]; vehicleTypeIds: string[] }): Promise<void> {
    const driver = await this.driverRepository.findOne({ where: { accountId } });
    if (!driver) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    const application = await this.applicationRepository.findOne({ where: { driverId: driver.id }, order: { createdAt: 'DESC' } });
    if (application?.status === ApplicationStatus.UNDER_REVIEW) {
      throw new CustomException(
        { code: 'APPLICATION_UNDER_REVIEW', message: 'Cannot update services while application is under verification.' },
        MessageType.ERROR,
        HttpStatus.FORBIDDEN
      );
    }

    await this.driverServiceRepository.delete({ driverId: driver.id });

    const services: DriverService[] = [];
    for (const serviceTypeId of serviceDto.serviceTypeIds) {
      for (const transmissionTypeId of serviceDto.transmissionTypeIds) {
        for (const vehicleTypeId of serviceDto.vehicleTypeIds) {
          services.push(this.driverServiceRepository.create({
            driverId: driver.id,
            serviceTypeId,
            transmissionTypeId,
            vehicleTypeId,
            createdBy: accountId,
          }));
        }
      }
    }

    await this.driverServiceRepository.save(services);
    this.clearDriverCache(accountId).catch(err => console.error('Cache clear failed:', err));
  }

  async updateSelfie(accountId: string, selfieDto: DriverSelfieDto): Promise<{ registrationStep: RegistrationStep; progress: number }> {
    const driver = await this.driverRepository.findOne({ where: { accountId } });
    if (!driver) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    const application = await this.applicationRepository.findOne({ where: { driverId: driver.id }, order: { createdAt: 'DESC' } });
    if (application?.status === ApplicationStatus.UNDER_REVIEW) {
      throw new CustomException(
        { code: 'APPLICATION_UNDER_REVIEW', message: 'Cannot update selfie while application is under verification.' },
        MessageType.ERROR,
        HttpStatus.FORBIDDEN
      );
    }

    driver.selfieUrl = selfieDto.selfieUrl;
    await this.driverRepository.save(driver);
    await this.updateRegistrationStep(accountId, RegistrationStep.SELFIE_UPLOADED);

    if (application && application.status === ApplicationStatus.REJECTED && application.selfieApproved === false) {
      application.status = ApplicationStatus.UNDER_REVIEW;
      application.selfieRejectionReason = null;
      await this.applicationRepository.save(application);
    }

    this.clearDriverCache(accountId).catch(err => console.error('Cache clear failed:', err));
    const progress = await this.calculateProgress(accountId);

    return { registrationStep: RegistrationStep.SELFIE_UPLOADED, progress };
  }

  async acceptTerms(accountId: string): Promise<{ registrationStep: RegistrationStep; progress: number; message: string }> {
    const driver = await this.driverRepository.findOne({ where: { accountId } });
    if (!driver) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    // Get application to set agreementAccepted
    const application = await this.applicationRepository.findOne({
      where: { accountId },
      order: { createdAt: 'DESC' },
    });

    if (!application) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    // Set both driver terms and application agreement
    driver.termsAccepted = true;
    application.agreementAccepted = true;
    application.agreementAcceptedAt = new Date();
    
    await this.driverRepository.save(driver);
    await this.applicationRepository.save(application);
    
    // Auto-submit application after accepting terms
    await this.submitApplication(accountId);
    
    this.clearDriverCache(accountId).catch(err => console.error('Cache clear failed:', err));
    const progress = await this.calculateProgress(accountId);

    return { 
      registrationStep: RegistrationStep.SUBMITTED, 
      progress,
      message: 'Terms accepted and application submitted successfully. Please wait for admin approval.'
    };
  }

  async getRegistrationProgress(accountId: string): Promise<RegistrationProgressResponseDto> {
    const driver = await this.driverRepository.findOne({ where: { accountId } });
    const application = await this.applicationRepository.findOne({
      where: { accountId },
      order: { createdAt: 'DESC' },
    });

    if (!driver || !application) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    const license = await this.driverLicenseRepository.findOne({ where: { driverId: driver.id } });
    const documentsCount = await this.driverDocumentRepository.count({ where: { driverId: driver.id } });
    const driverServicesCount = await this.driverServiceRepository.count({ where: { driverId: driver.id } });

    const completedSteps = {
      otpVerified: true,
      basicProfile: !!driver.name && !!driver.gender && !!driver.dateOfBirth,
      addressDetails: !!driver.address,
      experienceInfo: !!license,
      driverServices: driverServicesCount > 0,
      documentsUploaded: documentsCount >= 3,
      selfieUploaded: !!driver.selfieUrl,
      termsAccepted: !!driver.termsAccepted,
    };

    let currentStep = application.registrationStep;
    if (application.status === ApplicationStatus.APPROVED) {
      currentStep = RegistrationStep.SUBMITTED;
    } else if (!completedSteps.basicProfile) {
      currentStep = RegistrationStep.BASIC_PROFILE;
    } else if (!completedSteps.addressDetails) {
      currentStep = RegistrationStep.ADDRESS_DETAILS;
    } else if (!completedSteps.experienceInfo) {
      currentStep = RegistrationStep.EXPERIENCE_INFO;
    } else if (!completedSteps.driverServices) {
      currentStep = RegistrationStep.DRIVER_SERVICES;
    } else if (!completedSteps.documentsUploaded) {
      currentStep = RegistrationStep.DOCUMENTS_UPLOADED;
    } else if (!completedSteps.selfieUploaded) {
      currentStep = RegistrationStep.SELFIE_UPLOADED;
    } else if (!completedSteps.termsAccepted) {
      currentStep = RegistrationStep.TERMS_ACCEPTED;
    } else if (completedSteps.termsAccepted && application.registrationStep !== RegistrationStep.SUBMITTED) {
      currentStep = RegistrationStep.TERMS_ACCEPTED;
    } else if (application.registrationStep === RegistrationStep.SUBMITTED) {
      currentStep = RegistrationStep.SUBMITTED;
    }

    const progress = await this.calculateProgress(accountId);

    return {
      currentStep,
      status: application.status,
      progress,
      completedSteps,
    };
  }

  async updateDriverLocation(accountId: string, latitude: number, longitude: number): Promise<void> {
    const driver = await this.driverRepository.findOne({ where: { accountId } });
    if (!driver) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    let location = await this.driverLocationRepository.findOne({ where: { accountId } });
    if (location) {
      location.latitude = latitude;
      location.longitude = longitude;
      location.isActive = true;
    } else {
      location = this.driverLocationRepository.create({ accountId, latitude, longitude, isActive: true });
    }
    await this.driverLocationRepository.save(location);
    this.clearDriverCache(accountId).catch(err => console.error('Cache clear failed:', err));
  }

  private async calculateProgress(accountId: string): Promise<number> {
    const driver = await this.driverRepository.findOne({ where: { accountId } });
    if (!driver) return 0;

    const documents = await this.driverDocumentRepository.count({ where: { driverId: driver.id } });
    const license = await this.driverLicenseRepository.findOne({ where: { driverId: driver.id } });
    const driverServices = await this.driverServiceRepository.count({ where: { driverId: driver.id } });

    let progress = 0;
    if (driver.name) progress += 14;
    if (driver.address) progress += 14;
    if (license) progress += 14;
    if (driverServices > 0) progress += 14;
    if (documents >= 3) progress += 15;
    if (driver.selfieUrl) progress += 15;
    if (driver.termsAccepted) progress += 14;

    return progress;
  }

  private async updateRegistrationStep(accountId: string, step: RegistrationStep): Promise<void> {
    const application = await this.applicationRepository.findOne({
      where: { accountId },
      order: { createdAt: 'DESC' },
    });

    if (application) {
      application.registrationStep = step;
      await this.applicationRepository.save(application);
    }
  }

  private getNextSteps(status: ApplicationStatus | undefined, docCount: number, isVerified: boolean): string[] {
    const steps: string[] = [];

    if (!status || status === ApplicationStatus.PENDING) {
      if (docCount < 3) steps.push('Upload at least 3 documents including Driving License (mandatory)');
      if (docCount >= 3) steps.push('Submit your application for review');
    } else if (status === ApplicationStatus.UNDER_REVIEW) {
      steps.push('Your application is under review. Please wait for admin approval.');
    } else if (status === ApplicationStatus.REJECTED) {
      steps.push('Your application was rejected. Please check remarks and resubmit after corrections.');
    } else if (status === ApplicationStatus.APPROVED && isVerified) {
      steps.push('Your application is approved! You can now start accepting rides.');
    }

    return steps;
  }

  async getAllDriverDocuments(query: AdminDocumentsQueryDto): Promise<{ result: DriverDocument[]; count: number }> {
    const qb = this.driverDocumentRepository
      .createQueryBuilder('document')
      .leftJoinAndSelect('document.driver', 'driver')
      .leftJoinAndSelect('driver.account', 'account');

    if (query.driverName) {
      qb.andWhere('driver.name LIKE :driverName', { driverName: `%${query.driverName}%` });
    }

    if (query.documentNumber) {
      qb.andWhere('document.documentNumber LIKE :documentNumber', { documentNumber: `%${query.documentNumber}%` });
    }

    if (query.documentType) {
      qb.andWhere('document.documentType = :documentType', { documentType: query.documentType });
    }

    if (query.verificationStatus) {
      qb.andWhere('document.verificationStatus = :verificationStatus', { verificationStatus: query.verificationStatus });
    }

    const page = query.page || 1;
    const limit = query.limit || 20;
    const skip = (page - 1) * limit;

    qb.skip(skip).take(limit).orderBy('document.createdAt', 'DESC');

    const [result, count] = await qb.getManyAndCount();
    return { result, count };
  }

  private async clearDriverCache(accountId: string): Promise<void> {
    const patterns = [
      `driver:profile:${accountId}`,
      `driver:stats:${accountId}`,
      `driver:documents:${accountId}`,
      `driver:application:${accountId}`,
      `driver:*`,
      `drivers:*`
    ];
    await Promise.all(patterns.map(pattern => this.cacheService.del(pattern)));
  }

  private async clearAllRelatedCaches(accountId: string, driverId?: string, applicationId?: string): Promise<void> {
    const patterns = [
      `driver:profile:${accountId}`,
      `driver:stats:${accountId}`,
      `driver:documents:${accountId}`,
      `driver:application:${accountId}`,
      `driver:*`,
      `drivers:*`,
      `account:${accountId}`,
      `accounts:*`,
      `application:*`,
      `applications:*`,
      `app-stats:*`
    ];
    if (applicationId) patterns.push(`application:${applicationId}`);
    await Promise.all(patterns.map(pattern => this.cacheService.del(pattern)));
  }
  async getDriverStatistics(accountId: string): Promise<any> {
    const driver = await this.driverRepository.findOne({ where: { accountId } });
    if (!driver) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    const totalReviews = await this.rideRatingRepository.count({ where: { ratedToAccountId: accountId } });
    const upcomingRides = await this.rideRepository.count({
      where: [
        { driverAccountId: accountId, status: RideStatus.SCHEDULED },
        { driverAccountId: accountId, status: RideStatus.ACCEPTED }
      ]
    });

    return {
      rating: Number(driver.rating),
      totalReviews,
      totalUpcomingRides: upcomingRides,
      totalIncome: Number(driver.totalIncome)
    };
  }

  async getEarningsHistory(accountId: string, offset: number = 0, limit: number = 10): Promise<any> {
    
    
    const [rides, count] = await this.rideRepository.findAndCount({
      where: { driverAccountId: accountId, status: RideStatus.COMPLETED },
      order: { completedAt: 'DESC' },
      skip: offset,
      take: limit
    });

    const earnings = rides.map(ride => ({
      rideId: ride.rideId,
      scheduledAt: ride.scheduledAt,
      completedAt: ride.completedAt,
      actualFare: Number(ride.actualFare),
      commissionAmount: Number(ride.commissionAmount),
      earnings: Number(ride.driverEarnings),
      pickupLocation: ride.pickupLocation,
      dropoffLocation: ride.dropoffLocation
    }));

    const totalEarnings = earnings.reduce((sum, item) => sum + item.earnings, 0);

    return { earnings, totalEarnings, count };
  }
}
