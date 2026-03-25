/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable, HttpStatus, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { randomBytes } from 'crypto';
import { Ride } from '../entities/ride.entity';
import { ServiceType } from '../../service-types/entities/service-type.entity';
import { VehicleType } from '../../vehicle-types/entities/vehicle-type.entity';
import { TransmissionType } from '../../transmission-type/entities/transmission-type.entity';
import { BookRideDto } from '../dto/book-ride.dto';
import { IRideBookingService } from '../interfaces/ride-booking.interface';
import { DriverMatchingService } from './driver-matching.service';
import { MapsService } from '../../maps/maps.service';
import { ZoneService } from '../../zone/services/zone.service';
import { NotificationsService } from '../../notifications/notifications.service';
import { LiveDashboardService } from '../../live-dashboard/live-dashboard.service';
import { GlobalParametersService } from '../../global-parameters/global-parameters.service';
import { RideGateway } from '../../websocket/ride.gateway';
import { RideNotificationCleanupService } from './ride-notification-cleanup.service';
import { CustomException } from '../../../shared/exceptions/custom.exception';
import { MESSAGE_CODES } from '../../../shared/constants/message-codes';
import { MessageType } from '../../../shared/enums/message-type.enum';
import { RideStatus } from '../../../shared/enums/ride-status.enum';
import { ServiceTypeEnum } from '../../../shared/enums/service-type.enum';
import { TripType } from '../../../shared/enums/trip-type.enum';
import { NotificationType, NotificationCategory, NotificationPriority } from '../../../shared/enums/notification.enum';

@Injectable()
export class RideBookingService implements IRideBookingService {
  private readonly logger = new Logger(RideBookingService.name);

  constructor(
    @InjectRepository(Ride)
    private readonly rideRepository: Repository<Ride>,
    @InjectRepository(ServiceType)
    private readonly serviceTypeRepository: Repository<ServiceType>,
    @InjectRepository(VehicleType)
    private readonly vehicleTypeRepository: Repository<VehicleType>,
    @InjectRepository(TransmissionType)
    private readonly transmissionTypeRepository: Repository<TransmissionType>,
    private readonly driverMatchingService: DriverMatchingService,
    private readonly mapsService: MapsService,
    private readonly zoneService: ZoneService,
    private readonly notificationsService: NotificationsService,
    private readonly liveDashboardService: LiveDashboardService,
    private readonly globalParametersService: GlobalParametersService,
    private readonly rideGateway: RideGateway,
    private readonly rideNotificationCleanupService: RideNotificationCleanupService,
  ) {}

  async bookRide(userId: string, dto: BookRideDto): Promise<Ride> {
    const now = new Date();
    
    // Handle immediate booking vs scheduled booking based on isImmediate flag
    let scheduledAt: Date;
    let initialStatus: RideStatus;
    
    if (dto.isImmediate === true) {
      // Immediate booking - always SEARCHING regardless of scheduledAt
      scheduledAt = dto.scheduledAt ? new Date(dto.scheduledAt) : now;
      initialStatus = RideStatus.SEARCHING;
    } else if (dto.isImmediate === false) {
      // Scheduled booking - always SCHEDULED, will start searching 30 minutes before
      scheduledAt = dto.scheduledAt ? new Date(dto.scheduledAt) : now;
      initialStatus = RideStatus.SCHEDULED;
    } else {
      // Legacy behavior - determine based on time difference
      scheduledAt = dto.scheduledAt ? new Date(dto.scheduledAt) : now;
      const thirtyMinutesLater = new Date(now.getTime() + 30 * 60 * 1000);
      const isScheduled = scheduledAt > thirtyMinutesLater;
      initialStatus = isScheduled ? RideStatus.SCHEDULED : RideStatus.SEARCHING;
    }
    
    if (initialStatus === RideStatus.SEARCHING) {
      const todayStart = new Date(now);
      todayStart.setHours(0, 0, 0, 0);
      const todayEnd = new Date(now);
      todayEnd.setHours(23, 59, 59, 999);
      const thirtyMinutesLater = new Date(now.getTime() + 30 * 60 * 1000);
      const instantRideToday = await this.rideRepository.findOne({
        where: {
          userAccountId: userId,
          status: In([RideStatus.COMPLETED, RideStatus.IN_PROGRESS, RideStatus.SEARCHING, RideStatus.ACCEPTED, RideStatus.DRIVER_ARRIVING, RideStatus.DRIVER_ARRIVED]),
          scheduledAt: In([todayStart, todayEnd])
        }
      });
      if (instantRideToday && new Date(instantRideToday.scheduledAt) <= thirtyMinutesLater) {
        throw new CustomException(
          MESSAGE_CODES.RIDE_INSTANT_LIMIT,
          MessageType.ERROR,
          HttpStatus.BAD_REQUEST
        );
      }
    }
    if (initialStatus === RideStatus.SCHEDULED) {
      const timeWindow = 30 * 60 * 1000; // 30 minutes
      const scheduledStart = new Date(scheduledAt.getTime() - timeWindow);
      const scheduledEnd = new Date(scheduledAt.getTime() + timeWindow);
      const conflictingRide = await this.rideRepository.createQueryBuilder('ride')
        .where('ride.userAccountId = :userId', { userId })
        .andWhere('ride.status IN (:...statuses)', { statuses: [RideStatus.SCHEDULED, RideStatus.SEARCHING, RideStatus.ACCEPTED] })
        .andWhere('ride.scheduledAt BETWEEN :start AND :end', { start: scheduledStart, end: scheduledEnd })
        .getOne();
      if (conflictingRide) {
        throw new CustomException(
          MESSAGE_CODES.RIDE_SCHEDULE_CONFLICT,
          MessageType.ERROR,
          HttpStatus.BAD_REQUEST
        );
      }
    }
    const activeRide = await this.rideRepository.findOne({
      where: {
        userAccountId: userId,
        status: In([
          RideStatus.SEARCHING,
          RideStatus.ACCEPTED,
          RideStatus.DRIVER_ARRIVING,
          RideStatus.DRIVER_ARRIVED,
          RideStatus.IN_PROGRESS,
        ]),
      },
    });

    if (activeRide) {
      throw new CustomException(
        MESSAGE_CODES.RIDE_ALREADY_ACTIVE,
        MessageType.ERROR,
        HttpStatus.BAD_REQUEST
      );
    }

    const serviceType = await this.serviceTypeRepository.findOne({
      where: { id: dto.serviceId },
    });
    if (!serviceType) {
      throw new CustomException(
        MESSAGE_CODES.SERVICE_TYPE_NOT_FOUND,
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
        MESSAGE_CODES.TRANSMISSION_TYPE_NOT_FOUND,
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

    if (dto.scheduledAt && new Date(dto.scheduledAt) < now) {
      throw new CustomException(
        MESSAGE_CODES.RIDE_SCHEDULED_IN_PAST,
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

    const fareCalculation = await this.calculateFare(dto, serviceType, vehicleType, transmissionType);

    let distance = 0;
    let duration = 0;
    
    try {
      const directions = await this.mapsService.getDirections(
        { lat: dto.pickupLatitude, lng: dto.pickupLongitude },
        { lat: dto.dropoffLatitude, lng: dto.dropoffLongitude }
      );
      distance = Math.round((directions.distance / 1000) * 100) / 100;
      duration = Math.round(directions.duration / 60);
    } catch (error) {
      distance = this.calculateHaversineDistance(
        dto.pickupLatitude,
        dto.pickupLongitude,
        dto.dropoffLatitude,
        dto.dropoffLongitude
      );
      duration = Math.round((distance / 40) * 60);
    }

    const pickupZone = await this.zoneService.findZoneByCoordinates(dto.pickupLatitude, dto.pickupLongitude);

    const rideId = await this.generateRideId();
    const rideOtp = this.generateOtp();

    const rideData: Partial<Ride> = {
      rideId,
      userAccountId: userId,
      status: initialStatus,
      serviceId: dto.serviceId,
      vehicleTypeId: dto.vehicleTypeId,
      transmissionTypeId: dto.transmissionTypeId,
      tripType: dto.tripType,
      scheduledAt,
      hours: fareCalculation.totalHours || undefined,
      days: fareCalculation.totalDays || undefined,
      dayHours: fareCalculation.dayHours || undefined,
      nightHours: fareCalculation.nightHours || undefined,
      pickupLocation: dto.pickupLocation,
      pickupLatitude: dto.pickupLatitude,
      pickupLongitude: dto.pickupLongitude,
      dropoffLocation: dto.dropoffLocation,
      dropoffLatitude: dto.dropoffLatitude,
      dropoffLongitude: dto.dropoffLongitude,
      pickupZoneId: pickupZone?.id,
      dropoffZoneId: undefined,
      estimatedFare: fareCalculation.estimatedFare,
      distance,
      duration,
      promoCodeId: dto.promoCodeId,
      specialInstructions: dto.specialInstructions,
      rideOtp,
      rideOtpVerified: false,
      notifiedDriverIds: [], // Initialize empty array for tracking notified drivers
    };

    const ride = this.rideRepository.create(rideData);
    const savedRide = await this.rideRepository.save(ride);

    this.notificationsService.create({
      title: 'Ride Booked Successfully',
      message: `Your ride ${savedRide.rideId} has been booked. We're finding a driver for you.`,
      type: NotificationType.IN_APP,
      category: NotificationCategory.RIDE_BOOKED,
      priority: NotificationPriority.HIGH,
      userIds: [userId],
      createdBy: userId
    }).catch(() => {});
    
    // Send immediate WebSocket update to user with ride status
    const fullRideData = await this.rideRepository.findOne({
      where: { id: savedRide.id },
      relations: ['serviceType', 'vehicleType', 'transmissionType', 'userAccount', 'userAccount.userDetail']
    });
    if (fullRideData) {
      this.rideGateway.notifyRideStatusToUser(userId, fullRideData);
    }
    
    // Notify live dashboard about new ride booking
    this.liveDashboardService.notifyRideBooking({
      rideId: savedRide.rideId,
      userId,
      serviceName: serviceType.name,
      estimatedFare: savedRide.estimatedFare,
      pickupLocation: savedRide.pickupLocation,
      dropoffLocation: savedRide.dropoffLocation,
      status: savedRide.status,
      timestamp: new Date()
    });
    
    // Track status change for live dashboard
    this.liveDashboardService.notifyRideStatusChange({
      rideId: savedRide.rideId,
      userId,
      previousStatus: null,
      newStatus: initialStatus,
      serviceName: serviceType.name,
      estimatedFare: savedRide.estimatedFare,
      pickupLocation: savedRide.pickupLocation,
      dropoffLocation: savedRide.dropoffLocation,
      timestamp: new Date(),
      statusChangeReason: initialStatus === RideStatus.SCHEDULED ? 'Ride scheduled for future' : 'Immediate ride booking'
    });
    
    if (initialStatus === RideStatus.SEARCHING) {
      this.findAndNotifyDrivers(savedRide).catch((err) => {
        this.logger.error(`Failed to find/notify drivers: ${err.message}`);
      });
    }

    return savedRide;
  }

  private async calculateFare(
    dto: BookRideDto,
    serviceType: ServiceType,
    vehicleType: VehicleType,
    transmissionType: TransmissionType,
  ): Promise<{
    estimatedFare: number;
    totalHours: number;
    totalDays: number;
    dayHours: number;
    nightHours: number;
  }> {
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
      const startTime = dto.scheduledAt ? new Date(dto.scheduledAt) : new Date();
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
    const vehicleCharges = Number(vehicleType.fare || 0);
    const transmissionCharges = Number(transmissionType.fare || 0);

    if (bookingType === 'DAILY') {
      // Daily booking: Flat rate per day (no night charges)
      baseFare = Number(serviceType.baseFare || 0) * totalDays;
      
      // Apply trip type multiplier for outstation
      if (dto.tripType === TripType.TWO_WAY) {
        baseFare *= Number(serviceType.twoWayMultiplier || 1);
      } else if (dto.tripType === TripType.ONE_WAY) {
        baseFare *= Number(serviceType.oneWayMultiplier || 1);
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

    const estimatedFare = Math.round((baseFare + vehicleCharges + transmissionCharges) * 100) / 100;

    return {
      estimatedFare,
      totalHours,
      totalDays,
      dayHours,
      nightHours,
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
      const isNight = currentHour >= nightStartHour || currentHour < dayStartHour;

      if (isNight) {
        nightHours++;
      } else {
        dayHours++;
      }

      currentTime.setHours(currentTime.getHours() + 1);
    }

    return { dayHours, nightHours };
  }

  private async generateRideId(): Promise<string> {
    const now = new Date();
    const year = now.getFullYear();
    const month = (now.getMonth() + 1).toString().padStart(2, '0');
    const day = now.getDate().toString().padStart(2, '0');
    const random = randomBytes(2).readUInt16BE(0).toString().padStart(5, '0').slice(0, 5);
    return `RID${year}${month}${day}${random}`;
  }

  //RID

  private generateOtp(): string {
    const otp = randomBytes(3).readUIntBE(0, 3) % 900000 + 100000;
    return otp.toString();
  }

  private async findAndNotifyDrivers(ride: Ride): Promise<void> {
    const fullRideData = await this.rideRepository.findOne({
      where: { id: ride.id },
      relations: ['serviceType', 'vehicleType', 'transmissionType', 'userAccount', 'userAccount.userDetail']
    });
    if (fullRideData) {
      this.rideGateway.notifyRideStatusToUser(ride.userAccountId, fullRideData);
    }
    this.startContinuousSearch(ride);
  }

  private async startContinuousSearch(ride: Ride): Promise<void> {
    const globalParams = await this.globalParametersService.getGlobalParameters();
    const maxRadius = globalParams.driverSearchRadius || 10;
    const requestTimeout = (globalParams.rideRequestTimeout || 30) * 1000;
    const maxWaitTime = 2.5 * 60 * 1000;

    let currentRadius = 2;
    const radiusIncrement = 2;
    let searchStartTime = Date.now();
    let notifiedDriverIds: string[] = [];
    let searchActive = true;

    const overallTimeout = setTimeout(async () => {
      if (searchActive) {
        searchActive = false;
        await this.cancelRideNoDriverFound(ride);
      }
    }, maxWaitTime);

    const searchAtRadius = async () => {
      if (!searchActive) {
        clearTimeout(overallTimeout);
        return;
      }

      const elapsedTime = Date.now() - searchStartTime;

      const currentRide = await this.rideRepository.findOne({
        where: { id: ride.id },
        select: ['id', 'rideId', 'status', 'notifiedDriverIds']
      });

      if (!currentRide || currentRide.status !== RideStatus.SEARCHING) {
        searchActive = false;
        clearTimeout(overallTimeout);
        return;
      }

      notifiedDriverIds = currentRide.notifiedDriverIds || [];

      const drivers = await this.driverMatchingService.findNearbyDriversWithRadius(ride, currentRadius);
      const newDrivers = drivers.filter(d => !notifiedDriverIds.includes(d.accountId));

      if (newDrivers.length > 0) {
        const fullRideData = await this.rideRepository.findOne({
          where: { id: ride.id },
          relations: ['serviceType', 'vehicleType', 'transmissionType', 'userAccount', 'userAccount.userDetail']
        });

        if (fullRideData) {
          await this.driverMatchingService.notifyDrivers(newDrivers, fullRideData);
          const updatedNotifiedIds = [...notifiedDriverIds, ...newDrivers.map(d => d.accountId)];
          await this.rideRepository.update(ride.id, { notifiedDriverIds: updatedNotifiedIds });
        }
      }

      const nextSearchTime = searchStartTime + Math.ceil((elapsedTime + requestTimeout) / requestTimeout) * requestTimeout;
      const timeUntilNextSearch = nextSearchTime - Date.now();

      if (timeUntilNextSearch > 0 && elapsedTime + timeUntilNextSearch < maxWaitTime && currentRadius < maxRadius) {
        setTimeout(() => {
          if (searchActive) {
            currentRadius = Math.min(currentRadius + radiusIncrement, maxRadius);
            searchAtRadius();
          }
        }, timeUntilNextSearch);
      }
    };

    await searchAtRadius();
  }



  private async cancelRideNoDriverFound(ride: Ride): Promise<void> {
    await this.rideRepository.update(ride.id, {
      status: RideStatus.TIMEOUT,
      cancellationReason: 'No driver found after 2.5 minutes of searching',
      cancelledAt: new Date()
    });
    
    // INSTANT NOTIFICATION CLEANUP - Clean up all notifications for timed out ride
    // Exclude drivers who need to receive timeout dismissal messages
    const excludeDriverIds = [...(ride.notifiedDriverIds || [])];
    await this.rideNotificationCleanupService.cleanupRideNotifications(ride.rideId, [ride.userAccountId], excludeDriverIds);
    
    // CRITICAL: Notify all drivers who received this ride request to dismiss their floating screens
    if (ride.notifiedDriverIds && ride.notifiedDriverIds.length > 0) {
      this.rideGateway.notifyRideTimeoutToDrivers(ride.notifiedDriverIds, ride.rideId);
    }
    
    // Notify user via FCM
    this.notificationsService.create({
      title: 'Ride Timed Out - No Driver Available',
      message: `We couldn't find an available driver for your ride ${ride.rideId} within 2.5 minutes. Please try booking again.`,
      type: NotificationType.PUSH,
      category: NotificationCategory.RIDE_CANCELLED,
      priority: NotificationPriority.HIGH,
      userIds: [ride.userAccountId],
      createdBy: ride.userAccountId
    }).catch(() => {});
    
    // Send WebSocket update
    const fullRideData = await this.rideRepository.findOne({
      where: { id: ride.id },
      relations: ['serviceType', 'vehicleType', 'transmissionType', 'userAccount', 'userAccount.userDetail']
    });
    if (fullRideData) {
      this.rideGateway.notifyRideStatusToUser(ride.userAccountId, fullRideData);
    }
    
    // Notify admin dashboard about timeout
    this.liveDashboardService.notifyRideTimeout({
      rideId: ride.rideId,
      userId: ride.userAccountId,
      serviceName: 'Unknown',
      estimatedFare: ride.estimatedFare,
      pickupLocation: ride.pickupLocation,
      dropoffLocation: ride.dropoffLocation,
      status: RideStatus.TIMEOUT,
      timestamp: new Date(),
      timeoutReason: 'No driver found after 2.5 minutes of searching'
    });
    
    // Track status change for live dashboard
    this.liveDashboardService.notifyRideStatusChange({
      rideId: ride.rideId,
      userId: ride.userAccountId,
      previousStatus: RideStatus.SEARCHING,
      newStatus: RideStatus.TIMEOUT,
      serviceName: 'Unknown',
      estimatedFare: ride.estimatedFare,
      pickupLocation: ride.pickupLocation,
      dropoffLocation: ride.dropoffLocation,
      timestamp: new Date(),
      statusChangeReason: 'Automatic timeout - no driver found'
    });
    
  }

  // Method to handle scheduled rides - start searching 30 minutes before
  async startScheduledRideSearch(rideId: string): Promise<void> {
    const ride = await this.rideRepository.findOne({
      where: { rideId, status: RideStatus.SCHEDULED }
    });
    
    if (!ride) return;

    // Update status to SEARCHING and track status change
    await this.rideRepository.update(ride.id, {
      status: RideStatus.SEARCHING,
      notifiedDriverIds: [] // Initialize empty array for tracking
    });
    
    // Get updated ride data for WebSocket
    const updatedRide = await this.rideRepository.findOne({
      where: { id: ride.id },
      relations: ['serviceType', 'vehicleType', 'transmissionType', 'userAccount', 'userAccount.userDetail']
    });
    
    // Send WebSocket update to user - scheduled ride now searching
    if (updatedRide) {
      this.rideGateway.notifyRideStatusToUser(ride.userAccountId, updatedRide);
    }
    
    // Track status change for live dashboard
    this.liveDashboardService.notifyRideStatusChange({
      rideId: ride.rideId,
      userId: ride.userAccountId,
      previousStatus: RideStatus.SCHEDULED,
      newStatus: RideStatus.SEARCHING,
      serviceName: 'Unknown',
      estimatedFare: ride.estimatedFare,
      pickupLocation: ride.pickupLocation,
      dropoffLocation: ride.dropoffLocation,
      timestamp: new Date(),
      statusChangeReason: 'Scheduled ride search started'
    });
    
    // Notify user
    this.notificationsService.create({
      title: 'Finding Your Driver',
      message: `We're now searching for a driver for your scheduled ride ${ride.rideId}`,
      type: NotificationType.PUSH,
      category: NotificationCategory.SYSTEM,
      priority: NotificationPriority.HIGH,
      userIds: [ride.userAccountId],
    }).catch(() => {});
    
    // Start continuous driver search
    if (updatedRide) {
      this.startContinuousSearch(updatedRide).catch((err) => {
        this.logger.error(`Failed to start scheduled ride search for ${rideId}: ${err.message}`);
      });
    }
  }

  private calculateHaversineDistance(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number,
  ): number {
    const R = 6371;
    const dLat = this.toRad(lat2 - lat1);
    const dLon = this.toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRad(lat1)) *
        Math.cos(this.toRad(lat2)) *
          Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c * 100) / 100;
  }

  private toRad(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  // Cleanup method for stuck rides - should be called periodically
  async cleanupStuckRides(): Promise<void> {
    const maxWaitTime = 2.5 * 60 * 1000;
    const cutoffTime = new Date(Date.now() - maxWaitTime);

    const stuckRides = await this.rideRepository
      .createQueryBuilder('ride')
      .where('ride.status = :status', { status: RideStatus.SEARCHING })
      .andWhere('ride.createdAt < :cutoffTime', { cutoffTime })
      .select(['ride.id', 'ride.rideId', 'ride.userAccountId', 'ride.pickupLocation', 'ride.dropoffLocation', 'ride.estimatedFare', 'ride.createdAt'])
      .getMany();

    for (const ride of stuckRides) {
      await this.cancelRideNoDriverFound(ride);
    }
  }
}
