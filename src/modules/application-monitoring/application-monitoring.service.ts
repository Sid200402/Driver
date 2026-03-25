/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { HttpStatus, Injectable, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CacheService } from '../../core/services/cache.service';
import { QueryBuilderService, QueryConfig } from '../../core/services/query-builder.service';
import { MESSAGE_CODES } from '../../shared/constants/message-codes';
import { ApplicationStatus } from '../../shared/enums/application-status.enum';
import { MessageType } from '../../shared/enums/message-type.enum';
import { UserStatus, DefaultStatus } from '../../shared/enums/status.enum';
import { CustomException } from '../../shared/exceptions/custom.exception';
import { Account } from '../account/entities/account.entity';
import { Driver } from '../drivers/entities/driver.entity';
import { ApplicationQueryDto, UpdateApplicationStatusDto, GranularApprovalDto, RejectSectionDto, RejectApplicationDto } from './dto/application-monitoring.dto';
import { ApplicationListResponseDto } from './dto/application-response.dto';
import { ApplicationMonitoring } from './entities/application-monitoring.entity';
import { DriverDocument } from '../drivers/entities/driver-document.entity';
import { DriverService } from '../drivers/entities/driver-service.entity';
import { DocumentVerificationStatus } from '../../shared/enums/document-verification-status.enum';
import { Wallet } from '../wallet/entities/wallet.entity';
import { EmailService } from '../email/email.service';
import { NotificationsService } from '../notifications/notifications.service';
import { FirebaseService } from '../../core/services/firebase.service';
import { ISettingsService } from '../settings/interfaces/settings-service.interface';
import { IApplicationMonitoringService } from './interfaces/application-monitoring-service.interface';
import { RegistrationStep } from 'src/shared/enums/registration-step.enum';
import { EmailTemplateType } from '../../shared/enums/email.enum';
import { NotificationType, NotificationCategory, NotificationPriority } from '../../shared/enums/notification.enum';

@Injectable()
export class ApplicationMonitoringService implements IApplicationMonitoringService {
  private readonly CACHE_TTL = 300;

  private readonly queryConfig: QueryConfig<ApplicationMonitoring> = {
    alias: 'app',
    searchFields: [],
    sortableFields: ['createdAt', 'status', 'reviewedAt'],
    defaultSortField: 'createdAt',
    joins: [
      { relation: 'app.driver', alias: 'driver', type: 'left' },
      { relation: 'app.account', alias: 'account', type: 'left' },
      { relation: 'driver.state', alias: 'state', type: 'left' },
      { relation: 'driver.city', alias: 'city', type: 'left' },
      { relation: 'driver.pincode', alias: 'pincode', type: 'left' },
      { relation: 'driver.license', alias: 'license', type: 'left' },
      { relation: 'license.stateOfAuthority', alias: 'licenseState', type: 'left' },
      { relation: 'license.vehicleType', alias: 'vehicleType', type: 'left' },
      { relation: 'license.transmissionType', alias: 'transmissionType', type: 'left' },
      { relation: 'driver.documents', alias: 'documents', type: 'left' },
    ],
    customFilters: (qb, query) => {
      const appQuery = query as ApplicationQueryDto;
      if (appQuery.status) {
        qb.andWhere('app.status = :status', { status: appQuery.status });
      }
      if (appQuery.keyword) {
        qb.andWhere(
          '(driver.name LIKE :keyword OR account.email LIKE :keyword OR account.phoneNumber LIKE :keyword)',
          { keyword: `%${appQuery.keyword}%` }
        );
      }
      if (query.search) {
        qb.andWhere(
          '(driver.name LIKE :search OR account.email LIKE :search OR account.phoneNumber LIKE :search)',
          { search: `%${query.search}%` }
        );
      }
    },
  };

  constructor(
    @InjectRepository(ApplicationMonitoring)
    private readonly applicationRepository: Repository<ApplicationMonitoring>,
    @InjectRepository(Driver)
    private readonly driverRepository: Repository<Driver>,
    @InjectRepository(Account)
    private readonly accountRepository: Repository<Account>,
    @InjectRepository(DriverDocument)
    private readonly driverDocumentRepository: Repository<DriverDocument>,
    @InjectRepository(DriverService)
    private readonly driverServiceRepository: Repository<DriverService>,
    @InjectRepository(Wallet)
    private readonly walletRepository: Repository<Wallet>,
    private readonly cacheService: CacheService,
    private readonly queryBuilderService: QueryBuilderService,
    private readonly emailService: EmailService,
    private readonly notificationsService: NotificationsService,
    private readonly firebaseService: FirebaseService,
    @Inject('ISettingsService')
    private readonly settingsService: ISettingsService,
  ) { }

  private async invalidateCache(accountId?: string): Promise<void> {
    const patterns = ['application:*', 'applications:*', 'app-stats:*', 'driver:*', 'drivers:*', 'account:*', 'accounts:*'];
    if (accountId) {
      patterns.push(`driver:profile:${accountId}`, `account:${accountId}`);
    }
    await Promise.all(patterns.map(pattern => 
      this.cacheService.getKeys(pattern).then(keys => 
        Promise.all(keys.map(key => this.cacheService.del(key)))
      )
    ));
  }

  async createApplication(driverId: string): Promise<void> {
    const driver = await this.driverRepository.findOne({ where: { id: driverId } });

    if (!driver) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    const existingApplication = await this.applicationRepository.findOne({
      where: { driverId, status: ApplicationStatus.PENDING }
    });

    if (existingApplication) {
      throw new CustomException(MESSAGE_CODES.CONFLICT, MessageType.ERROR, HttpStatus.CONFLICT);
    }

    const application = this.applicationRepository.create({
      driverId,
      accountId: driver.accountId,
      status: ApplicationStatus.PENDING,
    });

    await this.applicationRepository.save(application);
    await this.invalidateCache(driver.accountId);
  }

  async findAllApplications(query: ApplicationQueryDto): Promise<{ result: any[]; count: number }> {
    const cacheKey = `applications:${JSON.stringify(query)}`;
    const cached = await this.cacheService.get<{ result: any[]; count: number }>(cacheKey);
    if (cached) return cached;

    const { offset = 0, limit = 10 } = query;
    const qb = this.queryBuilderService.buildQuery(
      this.applicationRepository,
      query,
      this.queryConfig,
    );

    const paginated = await this.queryBuilderService.paginate(qb, offset, limit);
    
    const allDocumentTypes = ['DRIVING_LICENSE', 'ADHAAR', 'PAN'];
    
    const transformedData = paginated.data.map(app => {
      if (app.driver) {
        const uploadedDocs = app.driver.documents || [];
        (app.driver as any).documents = allDocumentTypes.map(docType => {
          const uploaded = uploadedDocs.find(d => d.documentType === docType);
          return uploaded ? { 
            ...uploaded, 
            isUploaded: true 
          } : { 
            documentType: docType, 
            isUploaded: false,
            frontImageUrl: null,
            backImageUrl: null
          };
        });
      }
      return app;
    });

    const result = { result: transformedData, count: paginated.total };
    this.cacheService.set(cacheKey, result, this.CACHE_TTL).catch(err => console.error('Cache set failed:', err));
    return result;
  }

  async updateApplicationStatus(
    applicationId: string,
    updateDto: UpdateApplicationStatusDto,
    reviewedBy: string,
  ): Promise<void> {
    const application = await this.applicationRepository.findOne({
      where: { id: applicationId },
      relations: ['driver', 'account']
    });

    if (!application || !application.driver) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    application.status = updateDto.status;
    if (updateDto.remarks !== undefined) {
      application.remarks = updateDto.remarks;
    }
    application.reviewedBy = reviewedBy;
    application.reviewedAt = new Date();

    await this.applicationRepository.save(application);

    const account = await this.accountRepository.findOne({
      where: { id: application.driver.accountId },
    });

    if (!account) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    if (updateDto.status === ApplicationStatus.APPROVED) {
      account.status = UserStatus.ACTIVE;
      account.latest = false; // Registration complete
      application.registrationStep = RegistrationStep.SUBMITTED;
      application.driver.isVerified = true;

      const existingWallet = await this.walletRepository.findOne({ where: { accountId: account.id } });
      if (!existingWallet) {
        await this.walletRepository.save(
          this.walletRepository.create({
            accountId: account.id,
            balance: 0,
            totalRecharged: 0,
            totalDeducted: 0,
            status: DefaultStatus.ACTIVE,
            createdBy: reviewedBy,
          }),
        );
      }

      if (account.email) {
        this.emailService.sendTemplateEmail(
          EmailTemplateType.DRIVER_APPROVED,
          account.email,
          { name: application.driver.name, userId: account.userId }
        ).catch(err => console.error('Email send failed:', err));
      }

      // Send notifications: FCM (no DB) + Database (with DB)
      await this.sendApplicationNotifications(
        account.id, 
        'approved', 
        'Congratulations! Your driver application has been approved.',
        'You can now start accepting rides and earning with us.'
      );
    } else if (updateDto.status === ApplicationStatus.REJECTED) {
      account.status = UserStatus.REJECTED;
      application.driver.isVerified = false;

      if (account.email) {
        this.emailService.sendTemplateEmail(
          EmailTemplateType.DRIVER_REJECTED,
          account.email,
          { name: application.driver.name, reason: updateDto.remarks || 'Please contact support for details' }
        ).catch(err => console.error('Email send failed:', err));
      }

      // Send notifications: FCM (no DB) + Database (with DB)
      await this.sendApplicationNotifications(
        account.id, 
        'rejected', 
        'Your driver application has been rejected.',
        updateDto.remarks || 'Please contact support for more information.'
      );
    }

    await Promise.all([
      this.accountRepository.save(account),
      this.driverRepository.save(application.driver)
    ]);

    await this.invalidateCache(application.driver.accountId);
  }

  async getDashboardStats(): Promise<{
    pendingReview: number;
    backgroundChecks: number;
    approvedToday: number;
    documentsPending: number;
  }> {
    const cacheKey = 'app-stats:dashboard';
    let result = await this.cacheService.get<{
      pendingReview: number;
      backgroundChecks: number;
      approvedToday: number;
      documentsPending: number;
    }>(cacheKey);

    if (!result) {
      try {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const tomorrow = new Date(today);
        tomorrow.setDate(tomorrow.getDate() + 1);

        const [pendingReview, backgroundChecks, approvedToday, documentsPending] = await Promise.all([
          this.applicationRepository.count({ where: { status: ApplicationStatus.PENDING } }),
          this.applicationRepository.count({ where: { status: ApplicationStatus.UNDER_REVIEW } }),
          this.applicationRepository
            .createQueryBuilder('app')
            .where('app.status = :status', { status: ApplicationStatus.APPROVED })
            .andWhere('app.reviewedAt >= :today', { today })
            .andWhere('app.reviewedAt < :tomorrow', { tomorrow })
            .getCount(),
          this.driverRepository
            .createQueryBuilder('driver')
            .leftJoin('application_monitoring', 'app', 'app.driverId = driver.id')
            .leftJoin('driver_documents', 'doc', 'doc.driverId = driver.id')
            .where('app.status IN (:...statuses)', { statuses: [ApplicationStatus.PENDING, ApplicationStatus.UNDER_REVIEW] })
            .groupBy('driver.id')
            .having('COUNT(DISTINCT doc.documentType) < 4')
            .getCount()
        ]);

        result = { pendingReview, backgroundChecks, approvedToday, documentsPending };
        this.cacheService.set(cacheKey, result, this.CACHE_TTL).catch(err => console.error('Cache set failed:', err));
      } catch (error) {
        throw new CustomException(MESSAGE_CODES.INTERNAL_ERROR, MessageType.ERROR, HttpStatus.INTERNAL_SERVER_ERROR);
      }
    }

    return result;
  }

  async updateDocumentStatus(documentId: string, verificationStatus: DocumentVerificationStatus, rejectionReason: string | undefined, updatedBy: string): Promise<void> {
    const document = await this.driverDocumentRepository.findOne({ where: { id: documentId } });

    if (!document) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    document.verificationStatus = verificationStatus;
    document.rejectionReason = (rejectionReason || null) as any;
    document.verifiedBy = updatedBy;
    document.verifiedAt = new Date();
    document.updatedBy = updatedBy;
    
    await this.driverDocumentRepository.save(document);
    await this.invalidateCache();
  }

  async getApplicationById(applicationId: string): Promise<ApplicationMonitoring & { registrationProgress: { completedSteps: number; totalSteps: number; progressPercentage: number } }> {
    const cacheKey = `application:${applicationId}`;
    const cached = await this.cacheService.get<ApplicationMonitoring & { registrationProgress: { completedSteps: number; totalSteps: number; progressPercentage: number } }>(cacheKey);
    if (cached) return cached;

    const application = await this.applicationRepository.findOne({
      where: { id: applicationId },
      relations: [
        'driver',
        'account',
        'driver.state',
        'driver.city',
        'driver.pincode',
        'driver.license',
        'driver.license.stateOfAuthority',
        'driver.license.vehicleType',
        'driver.license.transmissionType',
        'driver.documents',
        'driver.driverServices',
        'driver.driverServices.serviceType',
        'driver.driverServices.transmissionType',
        'driver.driverServices.vehicleType',
      ],
    });

    if (!application) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    const allDocumentTypes = ['DRIVING_LICENSE', 'ADHAAR', 'PAN'];
    let completedSteps = 0;
    const totalSteps = 7;

    if (application.driver) {
      const uploadedDocs = application.driver.documents || [];
      const driverServicesCount = application.driver.driverServices?.length || 0;
      
      (application.driver as any).documents = allDocumentTypes.map(docType => {
        const uploaded = uploadedDocs.find(d => d.documentType === docType);
        return uploaded ? { 
          ...uploaded, 
          isUploaded: true 
        } : { 
          documentType: docType, 
          isUploaded: false,
          frontImageUrl: null,
          backImageUrl: null
        };
      });

      if (application.driver.name && application.driver.dateOfBirth) completedSteps++;
      if (application.driver.address) completedSteps++;
      if (application.driver.license) completedSteps++;
      if (driverServicesCount > 0) completedSteps++;
      if (uploadedDocs.length >= 3) completedSteps++;
      if (application.driver.selfieUrl) completedSteps++;
      if (application.driver.termsAccepted) completedSteps++;
    }

    const progressPercentage = Math.round((completedSteps / totalSteps) * 100);

    const result = {
      ...application,
      registrationProgress: {
        completedSteps,
        totalSteps,
        progressPercentage,
      },
    } as ApplicationMonitoring & { registrationProgress: { completedSteps: number; totalSteps: number; progressPercentage: number } };

    this.cacheService.set(cacheKey, result, this.CACHE_TTL).catch(err => console.error('Cache set failed:', err));
    return result;
  }

  async submitApplication(accountId: string): Promise<void> {
    const driver = await this.driverRepository.findOne({ where: { accountId } });
    
    if (!driver) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    const application = await this.applicationRepository.findOne({
      where: { accountId },
      order: { createdAt: 'DESC' }
    });

    if (!application) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    if (application.status !== ApplicationStatus.PENDING) {
      throw new CustomException(MESSAGE_CODES.CONFLICT, MessageType.ERROR, HttpStatus.CONFLICT);
    }

    const account = await this.accountRepository.findOne({ where: { id: accountId } });
    if (account) {
      account.latest = false;
      await this.accountRepository.save(account);
    }

    application.status = ApplicationStatus.UNDER_REVIEW;
    application.submittedAt = new Date();
    
    await this.applicationRepository.save(application);
    await this.invalidateCache(accountId);
  }

  async granularApproval(applicationId: string, approvalDto: GranularApprovalDto, reviewedBy: string): Promise<void> {
    const application = await this.applicationRepository.findOne({
      where: { id: applicationId },
      relations: ['driver', 'account']
    });

    if (!application) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    // Update each section approval status
    if (approvalDto.basicDetailsApproved !== undefined) {
      application.basicDetailsApproved = approvalDto.basicDetailsApproved;
      application.basicDetailsRejectionReason = approvalDto.basicDetailsRejectionReason || null;
    }

    if (approvalDto.documentsApproved !== undefined) {
      application.documentsApproved = approvalDto.documentsApproved;
      application.documentsRejectionReason = approvalDto.documentsRejectionReason || null;
    }

    if (approvalDto.experienceLicenseApproved !== undefined) {
      application.experienceLicenseApproved = approvalDto.experienceLicenseApproved;
      application.experienceLicenseRejectionReason = approvalDto.experienceLicenseRejectionReason || null;
    }

    if (approvalDto.addressApproved !== undefined) {
      application.addressApproved = approvalDto.addressApproved;
      application.addressRejectionReason = approvalDto.addressRejectionReason || null;
    }

    if (approvalDto.selfieApproved !== undefined) {
      application.selfieApproved = approvalDto.selfieApproved;
      application.selfieRejectionReason = approvalDto.selfieRejectionReason || null;
    }

    // Check if all sections are approved
    const allApproved = 
      application.basicDetailsApproved && 
      application.documentsApproved && 
      application.experienceLicenseApproved && 
      application.addressApproved &&
      application.selfieApproved;

    // Check if any section is rejected
    const anyRejected = 
      application.basicDetailsApproved === false || 
      application.documentsApproved === false || 
      application.experienceLicenseApproved === false || 
      application.addressApproved === false ||
      application.selfieApproved === false;

    if (allApproved) {
      // All sections approved - approve application
      application.status = ApplicationStatus.APPROVED;
      application.registrationStep = RegistrationStep.SUBMITTED;
      application.driver.isVerified = true;
      
      const account = await this.accountRepository.findOne({ where: { id: application.accountId } });
      if (account) {
        account.status = UserStatus.ACTIVE;
        account.latest = false; // Registration complete
        await this.accountRepository.save(account);
      }

      // Create wallet if doesn't exist
      const existingWallet = await this.walletRepository.findOne({ where: { accountId: application.accountId } });
      if (!existingWallet) {
        await this.walletRepository.save(
          this.walletRepository.create({
            accountId: application.accountId,
            balance: 0,
            totalRecharged: 0,
            totalDeducted: 0,
            status: DefaultStatus.ACTIVE,
            createdBy: reviewedBy,
          }),
        );
      }

      // Send notifications
      if (account?.email) {
        this.emailService.sendTemplateEmail(
          EmailTemplateType.DRIVER_APPROVED,
          account.email,
          { name: application.driver.name, userId: account.userId }
        ).catch(err => console.error('Email send failed:', err));
      }

      // Send notifications: FCM (no DB) + Database (with DB)
      await this.sendApplicationNotifications(
        application.accountId, 
        'approved', 
        'Congratulations! Your driver application has been approved.',
        'You can now start accepting rides and earning with us.'
      );

      await this.driverRepository.save(application.driver);
    } else if (anyRejected) {
      // Any section rejected - reject application
      application.status = ApplicationStatus.REJECTED;
      application.driver.isVerified = false;
      
      const account = await this.accountRepository.findOne({ where: { id: application.accountId } });
      if (account) {
        account.status = UserStatus.REJECTED;
        await this.accountRepository.save(account);

        if (account.email) {
          const rejectionReasons = [
            !application.basicDetailsApproved && application.basicDetailsRejectionReason,
            !application.documentsApproved && application.documentsRejectionReason,
            !application.experienceLicenseApproved && application.experienceLicenseRejectionReason,
            !application.addressApproved && application.addressRejectionReason,
            !application.selfieApproved && application.selfieRejectionReason,
          ].filter(Boolean).join(', ');

          this.emailService.sendTemplateEmail(
            EmailTemplateType.DRIVER_REJECTED,
            account.email,
            { name: application.driver.name, reason: rejectionReasons || 'Please contact support for details' }
          ).catch(err => console.error('Email send failed:', err));
        }

        this.notificationsService.create({
          title: 'Application Rejected',
          message: 'Your driver application has been rejected.',
          body: 'Please review the rejection reasons and resubmit after corrections.',
          type: NotificationType.PUSH,
          category: NotificationCategory.ALERT,
          priority: NotificationPriority.HIGH,
          userIds: [application.accountId],
        }).catch(err => console.error('Notification send failed:', err));

        // Send notifications: FCM (no DB) + Database (with DB)
        await this.sendApplicationNotifications(
          application.accountId, 
          'rejected', 
          'Your driver application has been rejected.',
          'Please review the rejection reasons and resubmit after corrections.'
        );
      }

      if (approvalDto.resubmissionDays !== undefined) {
        application.resubmissionDays = approvalDto.resubmissionDays;
        const allowedDate = new Date();
        if (approvalDto.resubmissionDays > 0) {
          allowedDate.setDate(allowedDate.getDate() + approvalDto.resubmissionDays);
        }
        application.resubmissionAllowedAt = allowedDate;
      }

      await this.driverRepository.save(application.driver);
    } else {
      // Partial review - keep status as UNDER_REVIEW
      application.status = ApplicationStatus.UNDER_REVIEW;
    }

    application.reviewedBy = reviewedBy;
    application.reviewedAt = new Date();
    await this.applicationRepository.save(application);
    await this.invalidateCache(application.accountId);
  }

  async acceptAgreement(accountId: string, agreementAccepted: boolean): Promise<void> {
    const application = await this.applicationRepository.findOne({ 
      where: { accountId },
      order: { createdAt: 'DESC' }
    });
    if (!application) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }
    if (application.agreementAccepted) {
      throw new CustomException({ code: 'ALREADY_ACCEPTED', message: 'Agreement already accepted' }, MessageType.ERROR, HttpStatus.CONFLICT);
    }
    application.agreementAccepted = agreementAccepted;
    application.agreementAcceptedAt = new Date();
    application.registrationStep = RegistrationStep.TERMS_ACCEPTED;
    await this.applicationRepository.save(application);
    await this.invalidateCache(accountId);
  }

  async rejectSection(applicationId: string, rejectDto: RejectSectionDto, reviewedBy: string): Promise<void> {
    const application = await this.applicationRepository.findOne({ where: { id: applicationId }, relations: ['driver', 'account'] });
    if (!application) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    const sectionMap = {
      basicDetails: { approved: 'basicDetailsApproved', reason: 'basicDetailsRejectionReason' },
      documents: { approved: 'documentsApproved', reason: 'documentsRejectionReason' },
      experienceLicense: { approved: 'experienceLicenseApproved', reason: 'experienceLicenseRejectionReason' },
      address: { approved: 'addressApproved', reason: 'addressRejectionReason' },
      selfie: { approved: 'selfieApproved', reason: 'selfieRejectionReason' },
    };

    const section = sectionMap[rejectDto.section];
    application[section.approved] = false;
    application[section.reason] = rejectDto.rejectionReason;
    application.status = ApplicationStatus.REJECTED;
    application.reviewedBy = reviewedBy;
    application.reviewedAt = new Date();

    if (rejectDto.resubmissionDays !== undefined) {
      application.resubmissionDays = rejectDto.resubmissionDays;
      const allowedDate = new Date();
      if (rejectDto.resubmissionDays > 0) {
        allowedDate.setDate(allowedDate.getDate() + rejectDto.resubmissionDays);
      }
      application.resubmissionAllowedAt = allowedDate;
    }

    await this.applicationRepository.save(application);

    const account = await this.accountRepository.findOne({ where: { id: application.accountId } });
    if (account) {
      account.status = UserStatus.REJECTED;
      await this.accountRepository.save(account);

      if (account.email) {
        this.emailService.sendTemplateEmail(
          EmailTemplateType.DRIVER_REJECTED,
          account.email,
          { name: application.driver.name, reason: rejectDto.rejectionReason }
        ).catch(err => console.error('Email send failed:', err));
      }

      this.notificationsService.create({
        title: `${rejectDto.section} Rejected`,
        message: `Your ${rejectDto.section} has been rejected.`,
        body: rejectDto.rejectionReason,
        type: NotificationType.PUSH,
        category: NotificationCategory.ALERT,
        priority: NotificationPriority.HIGH,
        userIds: [application.accountId],
      }).catch(err => console.error('Notification send failed:', err));

      // Send notifications: FCM (no DB) + Database (with DB)
      await this.sendApplicationNotifications(
        application.accountId, 
        'section_rejected', 
        `Your ${rejectDto.section} has been rejected.`,
        rejectDto.rejectionReason
      );
    }

    await this.invalidateCache(application.accountId);
  }

  async rejectApplication(applicationId: string, rejectDto: RejectApplicationDto, reviewedBy: string): Promise<void> {
    const application = await this.applicationRepository.findOne({ where: { id: applicationId }, relations: ['driver', 'account'] });
    if (!application) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    application.status = ApplicationStatus.REJECTED;
    application.remarks = rejectDto.remarks;
    application.reviewedBy = reviewedBy;
    application.reviewedAt = new Date();
    application.driver.isVerified = false;

    if (rejectDto.resubmissionDays !== undefined) {
      application.resubmissionDays = rejectDto.resubmissionDays;
      const allowedDate = new Date();
      if (rejectDto.resubmissionDays > 0) {
        allowedDate.setDate(allowedDate.getDate() + rejectDto.resubmissionDays);
      }
      application.resubmissionAllowedAt = allowedDate;
    }

    await this.applicationRepository.save(application);
    await this.driverRepository.save(application.driver);

    const account = await this.accountRepository.findOne({ where: { id: application.accountId } });
    if (account) {
      account.status = UserStatus.REJECTED;
      await this.accountRepository.save(account);

      if (account.email) {
        this.emailService.sendTemplateEmail(
          EmailTemplateType.DRIVER_REJECTED,
          account.email,
          { name: application.driver.name, reason: rejectDto.remarks }
        ).catch(err => console.error('Email send failed:', err));
      }

      this.notificationsService.create({
        title: 'Application Rejected',
        message: 'Your driver application has been rejected.',
        body: rejectDto.remarks,
        type: NotificationType.PUSH,
        category: NotificationCategory.ALERT,
        priority: NotificationPriority.HIGH,
        userIds: [application.accountId],
      }).catch(err => console.error('Notification send failed:', err));

      // Send notifications: FCM (no DB) + Database (with DB)
      await this.sendApplicationNotifications(
        application.accountId, 
        'rejected', 
        'Your driver application has been rejected.',
        rejectDto.remarks
      );
    }

    await this.invalidateCache(application.accountId);
  }

  private async sendApplicationNotifications(accountId: string, status: 'approved' | 'rejected' | 'section_rejected', message: string, body: string): Promise<void> {
    try {
      // Get account details and settings
      const [account, settings] = await Promise.all([
        this.accountRepository.findOne({ 
          where: { id: accountId }, 
          select: ['fcmToken', 'email', 'userId', 'roles'],
          relations: ['driver']
        }),
        this.settingsService.getSystemSettings()
      ]);

      if (!account) return;

      const companyLogoUrl = settings?.logoLight ?? undefined;
      const driverName = account.driver?.name || account.userId;

      // FCM Notification (no DB storage)
      if (account.fcmToken) {
        try {
          const fcmTitle = status === 'approved' 
            ? '🎉 Application Approved' 
            : status === 'section_rejected'
            ? '❌ Section Rejected'
            : '❌ Application Rejected';

          await this.firebaseService.sendNotification(
            [account.fcmToken],
            fcmTitle,
            `${message} ${body}`,
            { 
              type: 'application_status', 
              status,
              accountId 
            },
            companyLogoUrl
          );
        } catch (error) {
          // Silent error handling for FCM
        }
      }

      // Database Notification (important record)
      try {
        const dbTitle = status === 'approved' 
          ? 'Application Approved' 
          : status === 'section_rejected'
          ? 'Section Rejected'
          : 'Application Rejected';

        await this.notificationsService.create({
          title: dbTitle,
          message,
          body,
          type: NotificationType.IN_APP,
          category: NotificationCategory.ALERT,
          priority: NotificationPriority.HIGH,
          userIds: [accountId],
          createdBy: 'SYSTEM'
        });
      } catch (error) {
        // Silent error handling for DB notification
      }
    } catch (error) {
      // Silent error handling for entire notification process
    }
  }
}