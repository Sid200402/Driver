/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable, HttpStatus, BadRequestException, NotFoundException, Inject, forwardRef } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, Brackets, MoreThan } from 'typeorm';
import { toZonedTime } from 'date-fns-tz';
import { ServiceType } from '../service-types/entities/service-type.entity';
import { VehicleType } from '../vehicle-types/entities/vehicle-type.entity';
import { TransmissionType } from '../transmission-type/entities/transmission-type.entity';
import { PromoCode } from '../promo-code/entities/promo-code.entity';
import { Ride } from './entities/ride.entity';
import { Account } from '../account/entities/account.entity';
import { EstimateFareDto } from './dto/estimate-fare.dto';
import { CancelRideDto } from './dto/cancel-ride.dto';
import { RideHistoryQueryDto } from './dto/ride-history-query.dto';
import { CustomException } from '../../shared/exceptions/custom.exception';
import { MESSAGE_CODES } from '../../shared/constants/message-codes';
import { MessageType } from '../../shared/enums/message-type.enum';
import { TripType } from '../../shared/enums/trip-type.enum';
import { PromoCodeStatus } from '../../shared/enums/promo-code.enum';
import { ServiceTypeEnum } from '../../shared/enums/service-type.enum';
import { RideStatus } from '../../shared/enums/ride-status.enum';
import { UserRoles } from '../../shared/enums/accouts.enum';
import { PaymentMethod } from '../../shared/enums/payment-method.enum';
import { AdminRideQueryDto } from './dto/admin-ride-query.dto';
import { DriverMatchingService } from './services/driver-matching.service';
import { WalletService } from '../wallet/wallet.service';
import { NotificationsService } from '../notifications/notifications.service';
import { GlobalParametersService } from '../global-parameters/global-parameters.service';
import { EmailService } from '../email/email.service';
import { NotificationType, NotificationCategory, NotificationPriority } from '../../shared/enums/notification.enum';
import { RideStartService } from './services/ride-start.service';
import { EmailTemplateType } from '../../shared/enums/email.enum';

@Injectable()
export class RidesService {
  constructor(
    @InjectRepository(Ride)
    private readonly rideRepository: Repository<Ride>,
    @InjectRepository(ServiceType)
    private readonly serviceTypeRepository: Repository<ServiceType>,
    @InjectRepository(VehicleType)
    private readonly vehicleTypeRepository: Repository<VehicleType>,
    @InjectRepository(TransmissionType)
    private readonly transmissionTypeRepository: Repository<TransmissionType>,
    @InjectRepository(PromoCode)
    private readonly promoCodeRepository: Repository<PromoCode>,
    @InjectRepository(Account)
    private readonly accountRepository: Repository<Account>,
    @Inject(forwardRef(() => DriverMatchingService))
    private readonly driverMatchingService: DriverMatchingService,
    private readonly walletService: WalletService,
    private readonly notificationsService: NotificationsService,
    private readonly globalParametersService: GlobalParametersService,
    private readonly emailService: EmailService,
    private readonly rideStartService: RideStartService,
  ) {}

  async estimateFare(dto: EstimateFareDto): Promise<any> {
    const serviceType = await this.serviceTypeRepository.findOne({
      where: { id: dto.serviceId },
    });
    if (!serviceType) {
      throw new CustomException(
        { code: 'SERVICE_TYPE_001', message: `Service type not found with ID: ${dto.serviceId}` },
        MessageType.ERROR,
        HttpStatus.NOT_FOUND
      );
    }

    const vehicleType = await this.vehicleTypeRepository.findOne({
      where: { id: dto.vehicleTypeId },
    });
    if (!vehicleType) {
      throw new CustomException(
        MESSAGE_CODES.VEHICLE_TYPE_NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND
      );
    }

    const transmissionType = await this.transmissionTypeRepository.findOne({
      where: { id: dto.transmissionTypeId },
    });
    if (!transmissionType) {
      throw new CustomException(
        { code: 'TRANSMISSION_TYPE_001', message: 'Transmission type not found' },
        MessageType.ERROR,
        HttpStatus.NOT_FOUND
      );
    }

    if (!dto.hours && !dto.days) {
      throw new CustomException(
        MESSAGE_CODES.RIDE_HOURS_OR_DAYS_REQUIRED,
        MessageType.ERROR,
        HttpStatus.BAD_REQUEST
      );
    }

    // Validate based on service type configuration
    if (dto.hours && !serviceType.isHour) {
      throw new CustomException(
        MESSAGE_CODES.RIDE_HOURLY_NOT_ALLOWED,
        MessageType.ERROR,
        HttpStatus.BAD_REQUEST
      );
    }

    if (dto.days && !serviceType.isDay) {
      throw new CustomException(
        MESSAGE_CODES.RIDE_DAILY_NOT_ALLOWED,
        MessageType.ERROR,
        HttpStatus.BAD_REQUEST
      );
    }

    if (serviceType.isRideType && !dto.tripType) {
      throw new CustomException(
        MESSAGE_CODES.RIDE_TRIP_TYPE_REQUIRED,
        MessageType.ERROR,
        HttpStatus.BAD_REQUEST
      );
    }

    let totalHours = 0;
    let totalDays = 0;
    let dayHours = 0;
    let nightHours = 0;
    let bookingType: 'HOURLY' | 'DAILY' = 'HOURLY';

    // Rule: If hours > 12, convert to days
    if (dto.hours && dto.hours > 12) {
      totalDays = Math.ceil(dto.hours / 12);
      bookingType = 'DAILY';
    } else if (dto.hours) {
      totalHours = dto.hours;
      bookingType = 'HOURLY';
      
      // Calculate day/night split for hourly booking
      const startTime = dto.startTime ? new Date(dto.startTime) : new Date();
      const split = this.calculateDayNightHours(totalHours, startTime, serviceType);
      dayHours = split.dayHours;
      nightHours = split.nightHours;
    } else if (dto.days) {
      totalDays = dto.days;
      bookingType = 'DAILY';
    }

    // Calculate base fare
    let baseFare = 0;
    let nightCharges = 0;
    let vehicleCharges = Number(vehicleType.fare || 0);
    let transmissionCharges = Number(transmissionType.fare || 0);

    if (bookingType === 'DAILY') {
      // Daily booking: Flat rate per day (no night charges)
      baseFare = Number(serviceType.baseFare || 0) * totalDays;
      
      // Apply trip type multiplier for outstation
      if (dto.tripType === TripType.TWO_WAY) {
        const multiplier = Number(serviceType.twoWayMultiplier || 1);
        baseFare *= multiplier;
      } else if (dto.tripType === TripType.ONE_WAY) {
        const multiplier = Number(serviceType.oneWayMultiplier || 1);
        baseFare *= multiplier;
      }
    } else {
      // Hourly booking: Base fare always applies + night charges if applicable
      const dayRate = Number(serviceType.baseFare || 0);
      const nightRate = Number(serviceType.perHourNightPrice || 0);
      
      // Base fare is always charged (minimum 1 hour)
      baseFare = dayRate * Math.max(1, dayHours);
      
      // Add night charges if there are night hours
      nightCharges = nightRate * nightHours;
      baseFare += nightCharges;
    }

    // Calculate subtotal
    let subtotal = baseFare + vehicleCharges + transmissionCharges;

    // Apply promo code discount
    let discountAmount = 0;
    if (dto.promoCodeId) {
      const promoCode = await this.promoCodeRepository.findOne({
        where: { id: dto.promoCodeId },
      });
      
      if (promoCode && promoCode.status === PromoCodeStatus.ACTIVE) {
        if (promoCode.discountType === 'PERCENTAGE') {
          discountAmount = (subtotal * Number(promoCode.discountValue)) / 100;
          if (promoCode.maxDiscountAmount) {
            discountAmount = Math.min(discountAmount, Number(promoCode.maxDiscountAmount));
          }
        } else {
          discountAmount = Number(promoCode.discountValue);
        }
      }
    }

    const estimatedFare = Math.max(0, subtotal - discountAmount);

    return {
      estimatedFare: Number(estimatedFare.toFixed(2)),
      breakdown: {
        bookingType,
        totalHours: bookingType === 'HOURLY' ? totalHours : null,
        totalDays: bookingType === 'DAILY' ? totalDays : null,
        dayHours: bookingType === 'HOURLY' ? dayHours : null,
        nightHours: bookingType === 'HOURLY' ? nightHours : null,
        baseFare: Number(baseFare.toFixed(2)),
        nightCharges: Number(nightCharges.toFixed(2)),
        vehicleCharges: Number(vehicleCharges.toFixed(2)),
        transmissionCharges: Number(transmissionCharges.toFixed(2)),
        subtotal: Number(subtotal.toFixed(2)),
        discountAmount: Number(discountAmount.toFixed(2)),
      },
      serviceType: {
        id: serviceType.id,
        name: serviceType.name,
      },
      vehicleType: {
        id: vehicleType.id,
        name: vehicleType.name,
      },
      transmissionType: {
        id: transmissionType.id,
        name: transmissionType.type,
      },
    };
  }

  private calculateDayNightHours(
    totalHours: number,
    startTime: Date,
    serviceType: ServiceType,
  ): { dayHours: number; nightHours: number } {
    const dayStart = serviceType.dayStartTime || '06:00:00';
    const nightStart = serviceType.nightStartTime || '22:00:00';

    const dayStartHour = parseInt(dayStart.split(':')[0]);
    const nightStartHour = parseInt(nightStart.split(':')[0]);

    let dayHours = 0;
    let nightHours = 0;
    let currentTime = new Date(startTime);

    for (let i = 0; i < totalHours; i++) {
      const currentHour = currentTime.getHours();

      // Check if current hour is night time
      const isNight =
        currentHour >= nightStartHour || currentHour < dayStartHour;

      if (isNight) {
        nightHours++;
      } else {
        dayHours++;
      }

      currentTime.setHours(currentTime.getHours() + 1);
    }

    return { dayHours, nightHours };
  }

  async adminCancelRide(rideId: string, adminId: string, dto: CancelRideDto): Promise<Ride> {
    const ride = await this.rideRepository.findOne({
      where: { id: rideId },
      relations: ['serviceType', 'vehicleType', 'transmissionType'],
    });

    if (!ride) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND
      );
    }

    if (ride.status === RideStatus.COMPLETED || ride.status === RideStatus.CANCELLED) {
      throw new BadRequestException('Cannot cancel completed or already cancelled ride');
    }

    // Refund commission and tax if driver was assigned
    if (ride.driverAccountId && ride.commissionAmount && Number(ride.commissionAmount) > 0) {
      const refundAmount = Number(ride.commissionAmount) + Number(ride.taxAmount || 0);
      await this.walletService.refund({
        accountId: ride.driverAccountId,
        amount: refundAmount,
        description: `Refund for cancelled ride ${ride.rideId}`,
        referenceId: ride.id,
        refundReason: dto.cancellationReason || 'Admin cancelled ride'
      });
      // Note: Wallet service handles all refund notifications (FCM, in-app, email)
    }

    ride.status = RideStatus.CANCELLED;
    ride.cancelledAt = await this.getCurrentTime();
    ride.cancelledBy = 'ADMIN';
    if (dto.cancellationReason !== undefined) {
      ride.cancellationReason = dto.cancellationReason;
    }

    const savedRide = await this.rideRepository.save(ride);

    // Notify user
    this.notificationsService.create({
      title: 'Ride Cancelled',
      message: `Your ride ${savedRide.rideId} has been cancelled by admin. Reason: ${dto.cancellationReason || 'Not specified'}`,
      type: NotificationType.IN_APP,
      category: NotificationCategory.RIDE_CANCELLED,
      priority: NotificationPriority.HIGH,
      userIds: [savedRide.userAccountId],
      createdBy: adminId
    }).catch(() => {});

    // Notify driver if assigned
    if (savedRide.driverAccountId) {
      this.notificationsService.create({
        title: 'Ride Cancelled',
        message: `Ride ${savedRide.rideId} has been cancelled by admin. Reason: ${dto.cancellationReason || 'Not specified'}`,
        type: NotificationType.IN_APP,
        category: NotificationCategory.RIDE_CANCELLED,
        priority: NotificationPriority.HIGH,
        userIds: [savedRide.driverAccountId],
        createdBy: adminId
      }).catch(() => {});
    }

    return savedRide;
  }

  async getMyRide(userId: string, userRole?: UserRoles, status?: string): Promise<any> {
    if (!userRole) {
      const account = await this.accountRepository.findOne({ where: { id: userId }, select: ['roles'] });
      if (!account) {
        throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
      }
      userRole = account.roles;
    }

    const qb = this.rideRepository
      .createQueryBuilder('ride')
      .leftJoinAndSelect('ride.serviceType', 'serviceType')
      .leftJoinAndSelect('ride.vehicleType', 'vehicleType')
      .leftJoinAndSelect('ride.transmissionType', 'transmissionType')
      .leftJoinAndSelect('ride.userAccount', 'userAccount')
      .leftJoinAndSelect('userAccount.userDetail', 'userDetail')
      .leftJoinAndSelect('ride.driverAccount', 'driverAccount')
      .leftJoinAndSelect('driverAccount.driver', 'driver')
      .leftJoinAndSelect('driver.license', 'license');

    if (userRole === UserRoles.DRIVER) {
      qb.where('ride.driverAccountId = :userId', { userId });
    } else {
      qb.where('ride.userAccountId = :userId', { userId });
    }

    if (status) {
      qb.andWhere('ride.status = :status', { status });
    }

    qb.orderBy('ride.createdAt', 'DESC');

    const ride = await qb.getOne();
    
    if (ride) {
      // Get enhanced ride data with countdown and driver location info
      const enhancedData = await this.rideStartService.getEnhancedRideData(ride.id);
      
      if (enhancedData) {
        // Add fare breakdown and rating info
        enhancedData.fareBreakdown = this.calculateFareBreakdown(ride, userRole);
        const enhancedWithRating = this.enhanceRideWithRatingInfo(enhancedData, userRole);
        
        // Hide OTP from driver
        if (userRole === UserRoles.DRIVER) {
          enhancedWithRating.rideOtp = undefined;
        }
        
        return enhancedWithRating;
      } else {
        // Fallback to basic ride data with rating info
        const rideWithBreakdown = {
          ...ride,
          fareBreakdown: this.calculateFareBreakdown(ride, userRole)
        };
        const enhancedWithRating = this.enhanceRideWithRatingInfo(rideWithBreakdown, userRole);
        
        if (userRole === UserRoles.DRIVER) {
          enhancedWithRating.rideOtp = undefined;
        }
        return enhancedWithRating;
      }
    }

    return null;
  }

  async getMyRides(userId: string, userRole?: UserRoles, query?: RideHistoryQueryDto): Promise<{ rides: Ride[]; total: number }> {
    const { search, status, startDate, endDate, offset = 0, limit = 10 } = query || {};

    // Fetch role from Account table if not provided
    if (!userRole) {
      const account = await this.accountRepository.findOne({ where: { id: userId }, select: ['roles'] });
      if (!account) {
        throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
      }
      userRole = account.roles;
    }

    const qb = this.rideRepository
      .createQueryBuilder('ride')
      .leftJoinAndSelect('ride.serviceType', 'serviceType')
      .leftJoinAndSelect('ride.vehicleType', 'vehicleType')
      .leftJoinAndSelect('ride.transmissionType', 'transmissionType')
      .leftJoinAndSelect('ride.driverAccount', 'driverAccount')
      .leftJoinAndSelect('driverAccount.driver', 'driver')
      .leftJoinAndSelect('ride.userAccount', 'userAccount')
      .leftJoinAndSelect('userAccount.userDetail', 'userDetail');

    // Filter by role
    if (userRole === UserRoles.DRIVER) {
      qb.where('ride.driverAccountId = :userId', { userId });
    } else {
      qb.where('ride.userAccountId = :userId', { userId });
    }

    if (status) {
      qb.andWhere('ride.status = :status', { status });
    }

    if (startDate) {
      qb.andWhere('ride.scheduledAt >= :startDate', { startDate });
    }

    if (endDate) {
      qb.andWhere('ride.scheduledAt <= :endDate', { endDate });
    }

    if (search) {
      qb.andWhere(
        new Brackets((qb) => {
          qb.where('ride.rideId LIKE :search', { search: `%${search}%` })
            .orWhere('ride.pickupLocation LIKE :search', { search: `%${search}%` })
            .orWhere('ride.dropoffLocation LIKE :search', { search: `%${search}%` });
        })
      );
    }

    const [rides, total] = await qb
      .orderBy('ride.createdAt', 'DESC')
      .skip(offset)
      .take(limit)
      .getManyAndCount();

    const ridesWithBreakdown = rides.map(ride => {
      (ride as any).fareBreakdown = this.calculateFareBreakdown(ride, userRole);
      if (userRole === UserRoles.DRIVER) {
        (ride as any).rideOtp = undefined;
      }
      return ride;
    });

    return { rides: ridesWithBreakdown, total };
  }

  async getAllRidesAdmin(query: AdminRideQueryDto): Promise<{ rides: Ride[]; total: number }> {
    try {
      const { search, status, userId, driverId, serviceId, vehicleTypeId, transmissionTypeId, startDate, endDate, minFare, maxFare, offset = 0, limit = 10 } = query;

      const qb = this.rideRepository
        .createQueryBuilder('ride')
        .leftJoinAndSelect('ride.serviceType', 'serviceType')
        .leftJoinAndSelect('ride.vehicleType', 'vehicleType')
        .leftJoinAndSelect('ride.transmissionType', 'transmissionType')
        .leftJoinAndSelect('ride.userAccount', 'userAccount')
        .leftJoinAndSelect('userAccount.userDetail', 'userDetail')
        .leftJoinAndSelect('ride.driverAccount', 'driverAccount')
        .leftJoinAndSelect('driverAccount.driver', 'driver');

      if (userId) qb.andWhere('ride.userAccountId = :userId', { userId });
      if (driverId) qb.andWhere('ride.driverAccountId = :driverId', { driverId });
      if (serviceId) qb.andWhere('ride.serviceId = :serviceId', { serviceId });
      if (vehicleTypeId) qb.andWhere('ride.vehicleTypeId = :vehicleTypeId', { vehicleTypeId });
      if (transmissionTypeId) qb.andWhere('ride.transmissionTypeId = :transmissionTypeId', { transmissionTypeId });
      if (status) qb.andWhere('ride.status = :status', { status });
      if (startDate) qb.andWhere('ride.scheduledAt >= :startDate', { startDate });
      if (endDate) qb.andWhere('ride.scheduledAt <= :endDate', { endDate });
      if (minFare) qb.andWhere('ride.estimatedFare >= :minFare', { minFare });
      if (maxFare) qb.andWhere('ride.estimatedFare <= :maxFare', { maxFare });

      if (search) {
        qb.andWhere(
          new Brackets((qb) => {
            qb.where('ride.rideId LIKE :search', { search: `%${search}%` })
              .orWhere('ride.pickupLocation LIKE :search', { search: `%${search}%` })
              .orWhere('ride.dropoffLocation LIKE :search', { search: `%${search}%` });
          })
        );
      }

      const [rides, total] = await qb
        .orderBy('ride.createdAt', 'DESC')
        .skip(offset)
        .take(limit)
        .getManyAndCount();

      return { rides, total };
    } catch (error) {
      throw new CustomException(
        MESSAGE_CODES.INTERNAL_ERROR,
        MessageType.ERROR,
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
  }

  async getRideStats(): Promise<any> {
    const [total, completed, ongoing, pending, cancelled] = await Promise.all([
      this.rideRepository.count(),
      this.rideRepository.count({ where: { status: RideStatus.COMPLETED } }),
      this.rideRepository.count({ where: { status: In([RideStatus.ACCEPTED, RideStatus.DRIVER_ARRIVING, RideStatus.DRIVER_ARRIVED, RideStatus.IN_PROGRESS]) } }),
      this.rideRepository.count({ where: { status: In([RideStatus.SCHEDULED, RideStatus.SEARCHING]) } }),
      this.rideRepository.count({ where: { status: RideStatus.CANCELLED } }),
    ]);

    return {
      totalRides: total,
      completed,
      ongoing,
      pending,
      cancelled,
    };
  }

  async getDriverStats(driverId: string): Promise<any> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const [todayBookings, upcomingBookings, totalRides] = await Promise.all([
      this.rideRepository
        .createQueryBuilder('ride')
        .where('ride.driverAccountId = :driverId', { driverId })
        .andWhere('ride.scheduledAt >= :today', { today })
        .andWhere('ride.scheduledAt < :tomorrow', { tomorrow })
        .andWhere('ride.status IN (:...statuses)', {
          statuses: [RideStatus.ACCEPTED, RideStatus.DRIVER_ARRIVING, RideStatus.DRIVER_ARRIVED, RideStatus.IN_PROGRESS, RideStatus.COMPLETED],
        })
        .getCount(),
      this.rideRepository
        .createQueryBuilder('ride')
        .where('ride.driverAccountId = :driverId', { driverId })
        .andWhere('ride.scheduledAt >= :tomorrow', { tomorrow })
        .andWhere('ride.status IN (:...statuses)', {
          statuses: [RideStatus.SCHEDULED, RideStatus.ACCEPTED],
        })
        .getCount(),
      this.rideRepository.count({
        where: {
          driverAccountId: driverId,
          status: RideStatus.COMPLETED,
        },
      }),
    ]);

    return {
      todayBookings,
      upcomingBookings,
      totalRides,
    };
  }

  async declineRide(rideId: string, driverId: string): Promise<void> {
    // Check if driver notification is still valid
    const isValidNotification = await this.driverMatchingService.isDriverNotificationValid(rideId, driverId);
    if (!isValidNotification) {
      throw new CustomException(
        MESSAGE_CODES.RIDE_REQUEST_EXPIRED,
        MessageType.ERROR,
        HttpStatus.BAD_REQUEST
      );
    }

    const ride = await this.rideRepository.findOne({ where: { id: rideId } });

    if (!ride) {
      throw new CustomException(
        MESSAGE_CODES.RIDE_NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND
      );
    }

    if (ride.status !== RideStatus.SEARCHING) {
      throw new CustomException(
        MESSAGE_CODES.RIDE_NOT_IN_SEARCHING,
        MessageType.ERROR,
        HttpStatus.BAD_REQUEST
      );
    }

    // Mark notification as responded with decline
    await this.driverMatchingService.markNotificationResponded(rideId, driverId, 'DECLINED');

    // Driver declining doesn't need to do anything else - they already received notification once
    // and won't receive it again due to notifiedDriverIds tracking
    // The continuous search will automatically expand radius and find more drivers
  }

  async retryRide(rideId: string, userId: string): Promise<Ride> {
    const ride = await this.rideRepository.findOne({
      where: { id: rideId },
      relations: ['serviceType', 'vehicleType', 'transmissionType'],
    });

    if (!ride) {
      throw new NotFoundException('Ride not found');
    }

    if (ride.userAccountId !== userId) {
      throw new CustomException(
        MESSAGE_CODES.FORBIDDEN,
        MessageType.ERROR,
        HttpStatus.FORBIDDEN
      );
    }

    if (ride.status !== RideStatus.SEARCHING) {
      throw new BadRequestException('Can only retry rides that are searching for drivers');
    }

    const now = new Date();
    if (ride.lastNotificationAt) {
      const timeSinceLastNotification = now.getTime() - ride.lastNotificationAt.getTime();
      if (timeSinceLastNotification < 30000) {
        throw new BadRequestException('Please wait 30 seconds before retrying');
      }
    }

    const drivers = await this.driverMatchingService.findNearbyDrivers(ride);
    
    if (drivers.length === 0) {
      throw new BadRequestException('No drivers available at the moment');
    }

    await this.driverMatchingService.notifyDrivers(drivers, ride);

    const updatedRide = await this.rideRepository.findOne({
      where: { id: rideId },
      relations: ['serviceType', 'vehicleType', 'transmissionType', 'userAccount', 'driverAccount'],
    });

    if (!updatedRide) {
      throw new NotFoundException('Ride not found after update');
    }

    return updatedRide;
  }

  private calculateFareBreakdown(ride: Ride, userRole?: UserRoles): any {
    const estimatedFare = Number(ride.estimatedFare || 0);
    const vehicleCharges = Number(ride.vehicleType?.fare || 0);
    const transmissionCharges = Number(ride.transmissionType?.fare || 0);
    const commissionAmount = Number(ride.commissionAmount || 0);
    const taxAmount = Number(ride.taxAmount || 0);
    const discountAmount = Number(ride.discountAmount || 0);

    // Calculate service base fare (reverse calculation from estimated fare)
    const serviceFare = estimatedFare - vehicleCharges - transmissionCharges;

    const subtotal = estimatedFare;
    const totalFare = Number(ride.actualFare || ride.estimatedFare || 0);
    const driverEarnings = Number(ride.driverEarnings || (totalFare - commissionAmount - taxAmount));

    // Get trip type multiplier
    let tripTypeMultiplier: number | null = null;
    if (ride.tripType && ride.serviceType) {
      if (ride.tripType === TripType.ONE_WAY) {
        tripTypeMultiplier = Number(ride.serviceType.oneWayMultiplier || 1);
      } else if (ride.tripType === TripType.TWO_WAY) {
        tripTypeMultiplier = Number(ride.serviceType.twoWayMultiplier || 1);
      }
    }

    const breakdown: any = {
      serviceFare: Number(serviceFare.toFixed(2)),
      vehicleCharges: Number(vehicleCharges.toFixed(2)),
      transmissionCharges: Number(transmissionCharges.toFixed(2)),
      subtotal: Number(subtotal.toFixed(2)),
      discountAmount: Number(discountAmount.toFixed(2)),
      serviceTax: Number(taxAmount.toFixed(2)),
      totalFare: Number(totalFare.toFixed(2)),
      bookingType: ride.days ? 'DAILY' : 'HOURLY',
      tripType: ride.tripType || null,
      tripTypeMultiplier: tripTypeMultiplier,
      hours: ride.hours || null,
      days: ride.days || null,
      dayHours: ride.dayHours || null,
      nightHours: ride.nightHours || null,
    };

    // Only include commission and driver earnings for DRIVER role
    if (userRole === UserRoles.DRIVER) {
      breakdown.commissionAmount = Number(commissionAmount.toFixed(2));
      breakdown.driverEarnings = Number(driverEarnings.toFixed(2));
    }

    return breakdown;
  }

  private enhanceRideWithRatingInfo(ride: any, userRole?: UserRoles): any {
    // Add rating flags and information
    const enhancedRide = {
      ...ride,
      ratingInfo: {
        canRateUser: userRole === UserRoles.DRIVER && ride.status === RideStatus.COMPLETED && !ride.isRatedByDriver,
        canRateDriver: userRole === UserRoles.USER && ride.status === RideStatus.COMPLETED && !ride.isRatedByUser,
        isRatedByUser: ride.isRatedByUser || false,
        isRatedByDriver: ride.isRatedByDriver || false,
        userRating: ride.userAccount?.userDetail?.rating || 0,
        driverRating: ride.driverAccount?.driver?.rating || 0,
      }
    };

    // Add user and driver rating info to their respective objects
    if (enhancedRide.userAccount?.userDetail) {
      enhancedRide.userAccount.userDetail.averageRating = enhancedRide.userAccount.userDetail.rating || 0;
      enhancedRide.userAccount.userDetail.totalRides = enhancedRide.userAccount.userDetail.totalRides || 0;
    }

    if (enhancedRide.driverAccount?.driver) {
      enhancedRide.driverAccount.driver.averageRating = enhancedRide.driverAccount.driver.rating || 0;
      enhancedRide.driverAccount.driver.totalRides = enhancedRide.driverAccount.driver.totalRides || 0;
    }

    return enhancedRide;
  }

  async getRideById(rideId: string, userId: string): Promise<Ride> {
    const account = await this.accountRepository.findOne({ where: { id: userId }, select: ['roles'] });
    if (!account) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    const ride = await this.rideRepository
      .createQueryBuilder('ride')
      .leftJoinAndSelect('ride.serviceType', 'serviceType')
      .leftJoinAndSelect('ride.vehicleType', 'vehicleType')
      .leftJoinAndSelect('ride.transmissionType', 'transmissionType')
      .leftJoinAndSelect('ride.userAccount', 'userAccount')
      .leftJoinAndSelect('userAccount.userDetail', 'userDetail')
      .leftJoinAndSelect('ride.driverAccount', 'driverAccount')
      .leftJoinAndSelect('driverAccount.driver', 'driver')
      .where('ride.id = :rideId', { rideId })
      .getOne();

    if (!ride) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    // Allow Admin/Staff to view any ride
    const isAdmin = account.roles === UserRoles.ADMIN || account.roles === UserRoles.STAFF;
    if (!isAdmin && ride.userAccountId !== userId && ride.driverAccountId !== userId) {
      throw new CustomException(MESSAGE_CODES.FORBIDDEN, MessageType.ERROR, HttpStatus.FORBIDDEN);
    }

    (ride as any).fareBreakdown = this.calculateFareBreakdown(ride, account.roles);
    if (account.roles === UserRoles.DRIVER) {
      (ride as any).rideOtp = undefined;
    }

    return ride;
  }

  private async getCurrentTime(): Promise<Date> {
    const globalParams = await this.globalParametersService.getGlobalParameters();
    const timezone = globalParams.defaultTimezone;
    return toZonedTime(new Date(), timezone);
  }

  private async checkExcessiveCancellations(userId: string, userRole: UserRoles): Promise<void> {
    const last24Hours = new Date();
    last24Hours.setHours(last24Hours.getHours() - 24);

    const whereCondition = userRole === UserRoles.DRIVER 
      ? { driverAccountId: userId, status: RideStatus.CANCELLED, cancelledAt: MoreThan(last24Hours) }
      : { userAccountId: userId, status: RideStatus.CANCELLED, cancelledAt: MoreThan(last24Hours) };

    const cancellationCount = await this.rideRepository.count({ where: whereCondition });

    if (cancellationCount >= 3) {
      const account = await this.accountRepository.findOne({ 
        where: { id: userId }, 
        relations: userRole === UserRoles.DRIVER ? ['driver'] : ['userDetail'] 
      });

      const userName = userRole === UserRoles.DRIVER 
        ? account?.driver?.name || 'Unknown Driver'
        : (account?.userDetail?.firstName || 'Unknown') + ' ' + (account?.userDetail?.lastName || 'User');

      // Get all admin accounts
      const admins = await this.accountRepository.find({ where: { roles: UserRoles.ADMIN } });
      const adminIds = admins.map(admin => admin.id);

      if (adminIds.length > 0) {
        this.notificationsService.create({
          title: '⚠️ Excessive Cancellations Alert',
          message: `${userRole} "${userName}" has cancelled ${cancellationCount} rides in the last 24 hours. User ID: ${userId}`,
          type: NotificationType.IN_APP,
          category: NotificationCategory.SYSTEM,
          priority: NotificationPriority.URGENT,
          userIds: adminIds,
          createdBy: userId
        }).catch(() => {});
      }
    }
  }
}