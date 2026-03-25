/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable, HttpStatus, BadRequestException, Inject, forwardRef } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { toZonedTime } from 'date-fns-tz';
import { Ride } from '../entities/ride.entity';
import { Driver } from '../../drivers/entities/driver.entity';
import { CommissionRule } from '../../commission-master/entities/commission-rule.entity';
import { TaxMaster } from '../../tax-master/entities/tax-master.entity';
import { WalletThreshold } from '../../wallet-threshold/entities/wallet-threshold.entity';
import { GlobalParameter } from '../../global-parameters/entities/global-parameter.entity';
import { Account } from '../../account/entities/account.entity';
import { AcceptRideDto } from '../dto/accept-ride.dto';
import { IRideAcceptanceService } from '../interfaces/ride-acceptance.interface';
import { WalletService } from '../../wallet/wallet.service';
import { NotificationsService } from '../../notifications/notifications.service';
import { MapsService } from '../../maps/maps.service';
import { RideGateway } from '../../websocket/ride.gateway';
import { LiveDashboardService } from '../../live-dashboard/live-dashboard.service';
import { EmailService } from '../../email/email.service';
import { GlobalParametersService } from '../../global-parameters/global-parameters.service';
import { DriverMatchingService } from './driver-matching.service';
import { FirebaseService } from '../../../core/services/firebase.service';
import { CustomException } from '../../../shared/exceptions/custom.exception';
import { MESSAGE_CODES } from '../../../shared/constants/message-codes';
import { MessageType } from '../../../shared/enums/message-type.enum';
import { RideStatus } from '../../../shared/enums/ride-status.enum';
import { DriverActiveStatus } from '../../../shared/enums/driver-active-status.enum';
import { DefaultStatus } from '../../../shared/enums/status.enum';
import { CommissionType } from '../../../shared/enums/commission.enum';
import { NotificationType, NotificationCategory, NotificationPriority } from '../../../shared/enums/notification.enum';
import { EmailTemplateType } from '../../../shared/enums/email.enum';
import { getRandomFunnyMessage } from '../../../shared/utils/funny-messages.util';
import { RideCalculationService } from './ride-calculation.service';

@Injectable()
export class RideAcceptanceService implements IRideAcceptanceService {
  constructor(
    @InjectRepository(Ride)
    private readonly rideRepository: Repository<Ride>,
    @InjectRepository(Driver)
    private readonly driverRepository: Repository<Driver>,
    @InjectRepository(CommissionRule)
    private readonly commissionRuleRepository: Repository<CommissionRule>,
    @InjectRepository(TaxMaster)
    private readonly taxMasterRepository: Repository<TaxMaster>,
    @InjectRepository(WalletThreshold)
    private readonly walletThresholdRepository: Repository<WalletThreshold>,
    @InjectRepository(GlobalParameter)
    private readonly globalParameterRepository: Repository<GlobalParameter>,
    @InjectRepository(Account)
    private readonly accountRepository: Repository<Account>,
    private readonly walletService: WalletService,
    private readonly notificationsService: NotificationsService,
    private readonly mapsService: MapsService,
    private readonly rideGateway: RideGateway,
    private readonly liveDashboardService: LiveDashboardService,
    private readonly emailService: EmailService,
    private readonly globalParametersService: GlobalParametersService,
    @Inject(forwardRef(() => DriverMatchingService))
    private readonly driverMatchingService: DriverMatchingService,
    private readonly firebaseService: FirebaseService,
    private readonly rideCalculationService: RideCalculationService,
  ) { }

  async acceptRide(driverId: string, rideId: string): Promise<Ride> {
    const maxRetries = 3;
    let attempt = 0;

    while (attempt < maxRetries) {
      try {
        return await this.attemptAcceptRide(driverId, rideId);
      } catch (error) {
        if (error.message?.includes('OptimisticLockVersionMismatch') && attempt < maxRetries - 1) {
          attempt++;
          await new Promise(resolve => setTimeout(resolve, 50 * attempt));
          continue;
        }
        throw error;
      }
    }

    throw new CustomException(
      MESSAGE_CODES.RIDE_ACCEPT_FAILED,
      MessageType.ERROR,
      HttpStatus.CONFLICT
    );
  }

  private async attemptAcceptRide(driverId: string, rideId: string): Promise<Ride> {
    // Declare variables outside transaction scope
    let driver: Driver;
    let ride: Ride;
    let commissionAmount = 0;
    let taxAmount = 0;
    let savedRide: Ride;

    // Use database transaction with row locking to prevent race conditions
    const transactionResult = await this.rideRepository.manager.transaction(async manager => {
      // Check if driver notification is still valid
      const isValidNotification = await this.driverMatchingService.isDriverNotificationValid(rideId, driverId);
      if (!isValidNotification) {
        throw new CustomException(
          MESSAGE_CODES.RIDE_REQUEST_EXPIRED,
          MessageType.ERROR,
          HttpStatus.BAD_REQUEST
        );
      }

      // Lock the ride row to prevent concurrent updates
      const ride = await manager.findOne(Ride, {
        where: { id: rideId, status: RideStatus.SEARCHING },
        lock: { mode: 'pessimistic_write' }
      });

      if (!ride) {
        throw new CustomException(
          MESSAGE_CODES.RIDE_NOT_AVAILABLE,
          MessageType.ERROR,
          HttpStatus.NOT_FOUND
        );
      }

      // Check if ride already has a driver (double-check after lock)
      if (ride.driverAccountId) {
        throw new CustomException(
          MESSAGE_CODES.RIDE_ALREADY_ACCEPTED,
          MessageType.ERROR,
          HttpStatus.CONFLICT
        );
      }

      // Find driver within the same transaction
      const foundDriver = await manager.findOne(Driver, {
        where: { accountId: driverId, activeStatus: DriverActiveStatus.ONLINE },
      });

      if (!foundDriver) {
        throw new CustomException(
          MESSAGE_CODES.DRIVER_NOT_ONLINE,
          MessageType.ERROR,
          HttpStatus.BAD_REQUEST
        );
      }

      driver = foundDriver;

      if (!ride.distance || ride.distance === 0) {
        try {
          const directions = await this.mapsService.getDirections(
            { lat: ride.pickupLatitude, lng: ride.pickupLongitude },
            { lat: ride.dropoffLatitude, lng: ride.dropoffLongitude }
          );
          ride.distance = Math.round((directions.distance / 1000) * 100) / 100;
          ride.duration = Math.round(directions.duration / 60);
        } catch (error) {
          throw new CustomException(
            MESSAGE_CODES.RIDE_DISTANCE_CALCULATION_FAILED,
            MessageType.ERROR,
            HttpStatus.SERVICE_UNAVAILABLE
          );
        }
      }

      // Calculate and deduct commission and tax
      try {
        const result = await this.calculateAndDeductCommissionAndTax(
          driverId,
          ride,
          driver
        );
        commissionAmount = result.commissionAmount;
        taxAmount = result.taxAmount;
      } catch (error) {
        if (error instanceof CustomException) {
          throw error;
        }
        throw new CustomException(
          MESSAGE_CODES.WALLET_DEDUCTION_FAILED,
          MessageType.ERROR,
          HttpStatus.INTERNAL_SERVER_ERROR
        );
      }

      // Calculate driver to pickup duration and estimated arrival
      const driverToPickupInfo = await this.rideCalculationService.calculateDriverToPickupDuration(
        driverId,
        ride.pickupLatitude,
        ride.pickupLongitude
      );

      // Update ride within transaction
      ride.driverAccountId = driverId;
      ride.status = RideStatus.ACCEPTED;
      ride.acceptedAt = await this.getCurrentTime();
      ride.commissionAmount = commissionAmount;
      ride.taxAmount = taxAmount;
      ride.driverToPickupDuration = driverToPickupInfo.duration;
      ride.estimatedArrivalAt = driverToPickupInfo.estimatedArrivalAt;

      // Update driver status within transaction
      driver.activeStatus = DriverActiveStatus.BUSY;

      // Save both entities within the transaction
      savedRide = await manager.save(Ride, ride);
      await manager.save(Driver, driver);

      // Mark notification as responded (outside transaction for performance)
      await this.driverMatchingService.markNotificationResponded(rideId, driverId, 'ACCEPTED');

      return { savedRide, driver, ride, commissionAmount, taxAmount };

    }); // End of transaction

    // Extract values from transaction result
    savedRide = transactionResult.savedRide;
    driver = transactionResult.driver;
    ride = transactionResult.ride;
    commissionAmount = transactionResult.commissionAmount;
    taxAmount = transactionResult.taxAmount;

    // Notify admin dashboard about driver status change
    this.liveDashboardService.notifyDriverStatusChange({
      driverId: driver.id,
      accountId: driverId,
      name: driver.name,
      activeStatus: DriverActiveStatus.BUSY,
      previousStatus: DriverActiveStatus.ONLINE,
      timestamp: await this.getCurrentTime()
    });

    // Get all other notified drivers and notify them ride is no longer available
    const notifiedDrivers = await this.driverMatchingService.getNotifiedDriversForRide(rideId);
    const otherDrivers = notifiedDrivers.filter(id => id !== driverId);

    if (otherDrivers.length > 0) {
      this.rideGateway.notifyMultipleDriversRideUnavailable(otherDrivers, rideId);
    }

    // Fetch complete ride data with relations for websocket
    const completeRide = await this.rideRepository.findOne({
      where: { id: savedRide.id },
      relations: ['serviceType', 'vehicleType', 'transmissionType', 'userAccount', 'userAccount.userDetail', 'driverAccount', 'driverAccount.driver', 'driverAccount.driver.license']
    });

    // Send websocket notification to user
    if (completeRide) {
      this.rideGateway.notifyRideStatusToUser(ride.userAccountId, completeRide);

      // Notify admin dashboard about ride acceptance
      this.liveDashboardService.notifyRideBooking({
        rideId: completeRide.rideId,
        userId: completeRide.userAccountId,
        driverId: completeRide.driverAccountId,
        serviceName: completeRide.serviceType?.name,
        estimatedFare: completeRide.estimatedFare,
        pickupLocation: completeRide.pickupLocation,
        dropoffLocation: completeRide.dropoffLocation,
        status: completeRide.status,
        timestamp: await this.getCurrentTime()
      });

      // Track status change for live dashboard
      this.liveDashboardService.notifyRideStatusChange({
        rideId: completeRide.rideId,
        userId: completeRide.userAccountId,
        driverId: completeRide.driverAccountId,
        driverName: driver.name,
        previousStatus: RideStatus.SEARCHING,
        newStatus: RideStatus.ACCEPTED,
        serviceName: completeRide.serviceType?.name,
        estimatedFare: completeRide.estimatedFare,
        pickupLocation: completeRide.pickupLocation,
        dropoffLocation: completeRide.dropoffLocation,
        timestamp: await this.getCurrentTime(),
        statusChangeReason: `Driver ${driver.name} accepted the ride`
      });
    }

    // Send FCM notifications directly (no DB storage)
    const totalDeduction = commissionAmount + taxAmount;
    const [userAccount, driverAccount] = await Promise.all([
      this.accountRepository.findOne({ where: { id: ride.userAccountId }, select: ['fcmToken'] }),
      this.accountRepository.findOne({ where: { id: driverId }, select: ['fcmToken'] })
    ]);

    // FCM notification to driver about commission deduction (no DB storage)
    if (totalDeduction > 0 && driverAccount?.fcmToken) {
      this.firebaseService.sendNotification(
        [driverAccount.fcmToken],
        '💰 Commission Deducted',
        `Commission ₹${commissionAmount.toFixed(2)} + Tax ₹${taxAmount.toFixed(2)} = ₹${totalDeduction.toFixed(2)} deducted for ride ${savedRide.rideId}. Your earnings: ₹${(Number(savedRide.estimatedFare) - commissionAmount - taxAmount).toFixed(2)}`,
        { type: 'commission_deduction', rideId: savedRide.rideId }
      ).catch(() => {});
    }

    // FCM notification to user about ride acceptance (no DB storage)
    if (userAccount?.fcmToken) {
      this.firebaseService.sendNotification(
        [userAccount.fcmToken],
        '🚗 Driver Found!',
        `Driver ${driver.name} accepted your ride ${savedRide.rideId}! Fare: ₹${savedRide.estimatedFare}. Your OTP: ${savedRide.rideOtp}`,
        { type: 'ride_accepted', rideId: savedRide.rideId, otp: savedRide.rideOtp }
      ).catch(() => {});
    }

    return savedRide;
  }

  private async calculateAndDeductCommissionAndTax(
    driverAccountId: string,
    ride: Ride,
    driver: Driver
  ): Promise<{ commissionAmount: number; taxAmount: number }> {
    const commissionRule = await this.commissionRuleRepository.findOne({
      where: { serviceTypeId: ride.serviceId, status: DefaultStatus.ACTIVE },
    });

    const activeTaxes = await this.taxMasterRepository.find({
      where: { status: DefaultStatus.ACTIVE },
    });

    const estimatedFare = Number(ride.estimatedFare) || 0;

    let commissionAmount = 0;
    if (commissionRule) {
      const value = Number(commissionRule.value) || 0;
      commissionAmount = commissionRule.type === CommissionType.PERCENTAGE
        ? (estimatedFare * value) / 100
        : value;
    }

    // Tax is calculated on commission amount
    let taxAmount = 0;
    for (const tax of activeTaxes) {
      const percentage = Number(tax.percentage) || 0;
      taxAmount += (commissionAmount * percentage) / 100;
    }

    const totalDeduction = commissionAmount + taxAmount;

    const threshold = await this.walletThresholdRepository.findOne({
      where: { serviceTypeId: ride.serviceId, status: DefaultStatus.ACTIVE },
    });
    const minimumBalance = threshold?.minimumBalance || 0;

    const { balance } = await this.walletService.getBalance(driverAccountId);

    if (balance < totalDeduction) {
      const funnyMessage = getRandomFunnyMessage(balance);

      // Send immediate FCM notification - this should rarely happen now with smart notifications
      const driverAccount = await this.accountRepository.findOne({ 
        where: { id: driverAccountId }, 
        select: ['fcmToken'] 
      });
      
      if (driverAccount?.fcmToken) {
        this.firebaseService.sendNotification(
          [driverAccount.fcmToken],
          '🚗💳 Cannot Accept - Wallet Too Low',
          `${funnyMessage} You need ₹${totalDeduction.toFixed(2)} but only have ₹${balance.toFixed(2)}. Please recharge your wallet.`,
          { 
            type: 'ride_acceptance_failed_low_balance',
            rideId: ride.rideId,
            rideFare: ride.estimatedFare.toString(),
            requiredAmount: totalDeduction.toFixed(2),
            currentBalance: balance.toFixed(2)
          }
        ).catch(() => {});
      }

      throw new CustomException(
        MESSAGE_CODES.WALLET_INSUFFICIENT_BALANCE,
        MessageType.ERROR,
        HttpStatus.BAD_REQUEST
      );
    }

    // Deduct commission and tax in single transaction
    if (totalDeduction > 0) {
      const commissionDesc = commissionRule
        ? `Commission (${commissionRule.type === CommissionType.PERCENTAGE ? commissionRule.value + '%' : '₹' + commissionRule.value})`
        : 'Commission';

      const taxPercentage = activeTaxes.reduce((sum, tax) => sum + Number(tax.percentage || 0), 0);
      const taxDesc = taxAmount > 0 ? ` + Tax (${taxPercentage.toFixed(2)}% on commission)` : '';

      await this.walletService.deduct({
        accountId: driverAccountId,
        amount: totalDeduction,
        description: `${commissionDesc}${taxDesc} for ride ${ride.rideId}`,
        referenceId: ride.id,
      });
    }

    const account = await this.accountRepository.findOne({ where: { id: driverAccountId } });
    if (account?.email) {
      const { balance } = await this.walletService.getBalance(driverAccountId);
      this.emailService.sendTemplateEmail(
        EmailTemplateType.COMMISSION_INVOICE,
        account.email,
        {
          driverName: driver.name,
          rideId: ride.rideId,
          rideFare: Number(ride.estimatedFare).toFixed(2),
          commissionAmount: commissionAmount.toFixed(2),
          taxAmount: taxAmount.toFixed(2),
          totalDeduction: totalDeduction.toFixed(2),
          walletBalance: balance.toFixed(2),
          date: new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' }),
        }
      ).catch(() => { });
    }

    return { commissionAmount, taxAmount };
  }

  private async getCurrentTime(): Promise<Date> {
    const globalParams = await this.globalParametersService.getGlobalParameters();
    const timezone = globalParams.defaultTimezone;
    return toZonedTime(new Date(), timezone);
  }

  private async getGlobalParameters(): Promise<GlobalParameter> {
    let params = await this.globalParameterRepository.findOne({
      where: { status: DefaultStatus.ACTIVE },
    });

    if (!params) {
      params = this.globalParameterRepository.create({
        minDriverRating: 4.0,
      });
    }

    return params;
  }
}
