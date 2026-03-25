/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { ApplicationQueryDto, UpdateApplicationStatusDto } from '../dto/application-monitoring.dto';
import { ApplicationMonitoring } from '../entities/application-monitoring.entity';
import { DocumentVerificationStatus } from '../../../shared/enums/document-verification-status.enum';

export abstract class IApplicationMonitoringService {
  abstract createApplication(driverId: string): Promise<void>;
  abstract findAllApplications(query: ApplicationQueryDto): Promise<{ result: any[]; count: number }>;
  abstract getApplicationById(applicationId: string): Promise<ApplicationMonitoring & { registrationProgress: { completedSteps: number; totalSteps: number; progressPercentage: number } }>;
  abstract updateApplicationStatus(applicationId: string, updateDto: UpdateApplicationStatusDto, reviewedBy: string): Promise<void>;
  abstract updateDocumentStatus(documentId: string, verificationStatus: DocumentVerificationStatus, rejectionReason: string | undefined, updatedBy: string): Promise<void>;
  abstract getDashboardStats(): Promise<{
    pendingReview: number;
    backgroundChecks: number;
    approvedToday: number;
    documentsPending: number;
  }>;
  abstract submitApplication(accountId: string): Promise<void>;
}
