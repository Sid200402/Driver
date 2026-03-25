/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Ride } from '../entities/ride.entity';
import { RideCalculationService } from './ride-calculation.service';
import { RideGateway } from '../../websocket/ride.gateway';
import { RideStatus } from '../../../shared/enums/ride-status.enum';
import { CustomException } from '../../../shared/exceptions/custom.exception';
import { MESSAGE_CODES } from '../../../shared/constants/message-codes';
import { MessageType } from '../../../shared/enums/message-type.enum';
import { HttpStatus } from '@nestjs/common';

@Injectable()
export class RideStartService {
  constructor(
    @InjectRepository(Ride)
    private readonly rideRepository: Repository<Ride>,
    private readonly rideCalculationService: RideCalculationService,
    private readonly rideGateway: RideGateway,
  ) {}

  /**
   * Start a ride and initialize countdown
   */
  async startRide(rideId: string, driverAccountId: string): Promise<Ride> {
    const ride = await this.rideRepository.findOne({
      where: { 
        id: rideId, 
        driverAccountId,
        status: RideStatus.DRIVER_ARRIVED 
      },
      relations: ['serviceType', 'vehicleType', 'transmissionType', 'userAccount', 'userAccount.userDetail', 'driverAccount', 'driverAccount.driver']
    });

    if (!ride) {
      throw new CustomException(
        MESSAGE_CODES.RIDE_NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND
      );
    }

    const now = new Date();
    
    // Update ride status and start time
    ride.status = RideStatus.IN_PROGRESS;
    ride.startedAt = now;
    
    // Calculate countdown end time for hourly/daily rides
    const countdownEndTime = this.rideCalculationService.calculateCountdownEndTime(ride);
    if (countdownEndTime) {
      ride.countdownEndTime = countdownEndTime;
    }

    const savedRide = await this.rideRepository.save(ride);

    // Send WebSocket updates with countdown info
    await this.sendRideStartNotifications(savedRide);

    return savedRide;
  }

  /**
   * Get enhanced ride data with countdown and driver location info
   */
  async getEnhancedRideData(rideId: string): Promise<any> {
    const ride = await this.rideRepository.findOne({
      where: { id: rideId },
      relations: ['serviceType', 'vehicleType', 'transmissionType', 'userAccount', 'userAccount.userDetail', 'driverAccount', 'driverAccount.driver']
    });

    if (!ride) {
      return null;
    }

    // Get countdown information
    const countdownInfo = this.rideCalculationService.getCountdownInfo(ride);

    // Enhanced ride data
    const enhancedData = {
      ...ride,
      // Driver to pickup information
      driverToPickup: {
        duration: ride.driverToPickupDuration,
        estimatedArrivalAt: ride.estimatedArrivalAt,
        formattedDuration: this.formatDuration(ride.driverToPickupDuration)
      },
      // Countdown information
      countdown: {
        endTime: countdownInfo.countdownEndTime,
        remainingTime: countdownInfo.remainingTime,
        remainingHours: countdownInfo.remainingHours,
        remainingMinutes: countdownInfo.remainingMinutes,
        remainingDays: countdownInfo.remainingDays,
        isExpired: countdownInfo.isExpired,
        type: countdownInfo.countdownType,
        formattedRemaining: this.formatCountdown(countdownInfo)
      },
      // Additional metadata
      metadata: {
        isCountdownActive: ride.status === RideStatus.IN_PROGRESS && countdownInfo.countdownEndTime !== null,
        hasDriverLocation: ride.driverToPickupDuration !== null,
        rideType: ride.hours ? 'HOURLY' : ride.days ? 'DAILY' : 'REGULAR'
      }
    };

    return enhancedData;
  }

  /**
   * Send real-time countdown updates via WebSocket (called on-demand)
   */
  async sendCountdownUpdate(rideId: string): Promise<void> {
    const enhancedData = await this.getEnhancedRideData(rideId);
    
    if (!enhancedData || enhancedData.status !== RideStatus.IN_PROGRESS) {
      return;
    }

    // Send to user
    this.rideGateway.notifyRideStatusToUser(enhancedData.userAccountId, enhancedData);

    // Send to driver if assigned
    if (enhancedData.driverAccountId) {
      this.rideGateway.sendNotificationToDriver(enhancedData.driverAccountId, {
        type: 'RIDE_COUNTDOWN_UPDATE',
        rideId: enhancedData.rideId,
        countdown: enhancedData.countdown,
        timestamp: new Date().toISOString()
      });
    }
  }

  private async sendRideStartNotifications(ride: Ride): Promise<void> {
    const enhancedData = await this.getEnhancedRideData(ride.id);
    
    if (enhancedData) {
      // Send to user
      this.rideGateway.notifyRideStatusToUser(ride.userAccountId, enhancedData);

      // Send to driver
      if (ride.driverAccountId) {
        this.rideGateway.sendNotificationToDriver(ride.driverAccountId, {
          type: 'RIDE_STARTED',
          rideId: ride.rideId,
          countdown: enhancedData.countdown,
          message: 'Ride has started. Countdown is now active.',
          timestamp: new Date().toISOString()
        });
      }
    }
  }

  private formatDuration(minutes: number | null): string {
    if (!minutes) return 'Unknown';
    
    if (minutes < 60) {
      return `${minutes} min${minutes !== 1 ? 's' : ''}`;
    }
    
    const hours = Math.floor(minutes / 60);
    const remainingMinutes = minutes % 60;
    
    if (remainingMinutes === 0) {
      return `${hours} hour${hours !== 1 ? 's' : ''}`;
    }
    
    return `${hours}h ${remainingMinutes}m`;
  }

  private formatCountdown(countdownInfo: any): string {
    if (!countdownInfo.countdownEndTime || countdownInfo.isExpired) {
      return 'Expired';
    }

    if (countdownInfo.countdownType === 'DAILY') {
      if (countdownInfo.remainingDays > 0) {
        return `${countdownInfo.remainingDays} day${countdownInfo.remainingDays !== 1 ? 's' : ''} ${countdownInfo.remainingHours}h remaining`;
      } else {
        return `${countdownInfo.remainingHours}h ${countdownInfo.remainingMinutes}m remaining`;
      }
    } else {
      return `${countdownInfo.remainingHours}h ${countdownInfo.remainingMinutes}m remaining`;
    }
  }
}