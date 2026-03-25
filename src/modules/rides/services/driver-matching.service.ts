/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable, Logger, Inject, forwardRef } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Driver } from '../../drivers/entities/driver.entity';
import { Ride } from '../entities/ride.entity';
import { GlobalParameter } from '../../global-parameters/entities/global-parameter.entity';
import { Wallet } from '../../wallet/entities/wallet.entity';
import { RideGateway } from '../../websocket/ride.gateway';
import { NotificationGateway } from '../../websocket/notification.gateway';
import { NotificationsService } from '../../notifications/notifications.service';
import { FirebaseService } from '../../../core/services/firebase.service';
import { CacheService } from '../../../core/services/cache.service';
import { IDriverMatchingService } from '../interfaces/driver-matching.interface';
import { DriverActiveStatus } from '../../../shared/enums/driver-active-status.enum';
import { DefaultStatus } from '../../../shared/enums/status.enum';
import { NotificationType, NotificationCategory, NotificationPriority } from '../../../shared/enums/notification.enum';
import { Account } from '../../account/entities/account.entity';
import { getRandomFunnyMessage } from '../../../shared/utils/funny-messages.util';
import { DriversService } from '../../drivers/drivers.service';
import { DriverAnalyticsService } from './driver-analytics.service';

// Interface for driver notification cache data
interface DriverNotificationCache {
  rideId: string;
  driverId: string;
  sentAt: string;
  expiresAt: string;
  status: 'SENT' | 'EXPIRED' | 'RESPONDED' | 'CANCELLED';
  responseReason?: string;
  respondedAt?: string;
}

@Injectable()
export class DriverMatchingService implements IDriverMatchingService {
  private readonly logger = new Logger(DriverMatchingService.name);
  private readonly MIN_WALLET_BALANCE = 100;

  constructor(
    @InjectRepository(Driver)
    private readonly driverRepository: Repository<Driver>,

    @InjectRepository(GlobalParameter)
    private readonly globalParameterRepository: Repository<GlobalParameter>,

    @InjectRepository(Wallet)
    private readonly walletRepository: Repository<Wallet>,

    @InjectRepository(Account)
    private readonly accountRepository: Repository<Account>,

    @InjectRepository(Ride)
    private readonly rideRepository: Repository<Ride>,

    @Inject(forwardRef(() => RideGateway))
    private readonly rideGateway: RideGateway,

    @Inject(forwardRef(() => NotificationGateway))
    private readonly notificationGateway: NotificationGateway,

    private readonly firebaseService: FirebaseService,
    private readonly notificationsService: NotificationsService,
    private readonly cacheService: CacheService,
    @Inject(forwardRef(() => DriversService))
    private readonly driversService: DriversService,
    private readonly driverAnalyticsService: DriverAnalyticsService,
  ) { }

  async findNearbyDrivers(ride: Ride): Promise<Driver[]> {
    const globalParams = await this.getGlobalParameters();
    const searchRadius = globalParams.driverSearchRadius;

    // Step 1: Check total drivers in system
    const totalDrivers = await this.driverRepository.count();
    
    // Step 2: Check online drivers
    const onlineDrivers = await this.driverRepository.count({
      where: { activeStatus: DriverActiveStatus.ONLINE }
    });
    
    // Step 3: Check verified online drivers
    const verifiedOnlineDrivers = await this.driverRepository.count({
      where: { 
        activeStatus: DriverActiveStatus.ONLINE,
        isVerified: true 
      }
    });
    
    // Step 4: Check drivers with active locations
    const driversWithLocations = await this.driverRepository
      .createQueryBuilder('driver')
      .leftJoin('driver_locations', 'location', 'location.accountId = driver.accountId')
      .where('driver.activeStatus = :status', { status: DriverActiveStatus.ONLINE })
      .andWhere('driver.isVerified = true')
      .andWhere('location.isActive = true')
      .andWhere('location.latitude IS NOT NULL')
      .andWhere('location.longitude IS NOT NULL')
      .getCount();
    
    // Step 5: Check drivers with matching service
    const driversWithService = await this.driverRepository
      .createQueryBuilder('driver')
      .leftJoin('driver_locations', 'location', 'location.accountId = driver.accountId')
      .leftJoin('driver_services', 'ds', 'ds.driverId = driver.id')
      .where('driver.activeStatus = :status', { status: DriverActiveStatus.ONLINE })
      .andWhere('driver.isVerified = true')
      .andWhere('location.isActive = true')
      .andWhere('location.latitude IS NOT NULL')
      .andWhere('location.longitude IS NOT NULL')
      .andWhere('ds.serviceTypeId = :serviceTypeId', {
        serviceTypeId: ride.serviceId,
      })
      .getCount()
    if (driversWithService === 0) {   
      if (driversWithService === 0 && driversWithLocations > 0) {

        const driverServicesQuery = `
          SELECT d."accountId", d.name, ds."serviceTypeId", st.name as "serviceName"
          FROM drivers d
          LEFT JOIN driver_services ds ON ds."driverId" = d.id
          LEFT JOIN service_types st ON st.id = ds."serviceTypeId"
          WHERE d."activeStatus" = '${DriverActiveStatus.ONLINE}' AND d."isVerified" = true
          LIMIT 5
        `;
        const services = await this.driverRepository.query(driverServicesQuery);
      }
    }

    const nearbyDrivers = await this.driverRepository
      .createQueryBuilder('driver')
      .leftJoin('driver_locations', 'location', 'location.accountId = driver.accountId')
      .leftJoin('driver_services', 'ds', 'ds.driverId = driver.id')
      .leftJoinAndSelect('driver.account', 'account')
      .where('driver.activeStatus = :status', { status: DriverActiveStatus.ONLINE })
      .andWhere('driver.isVerified = true')
      .andWhere('location.isActive = true')
      .andWhere('location.latitude IS NOT NULL')
      .andWhere('location.longitude IS NOT NULL')
      .andWhere('ds.serviceTypeId = :serviceTypeId', {
        serviceTypeId: ride.serviceId,
      })
      .andWhere(
        `(
          6371 * acos(
            cos(radians(:lat)) * cos(radians(location.latitude)) *
            cos(radians(location.longitude) - radians(:lng)) +
            sin(radians(:lat)) * sin(radians(location.latitude))
          )
        ) <= :radius`,
        {
          lat: ride.pickupLatitude,
          lng: ride.pickupLongitude,
          radius: searchRadius,
        },
      )
      .addSelect(
        `(
          6371 * acos(
            cos(radians(:lat)) * cos(radians(location.latitude)) *
            cos(radians(location.longitude) - radians(:lng)) +
            sin(radians(:lat)) * sin(radians(location.latitude))
          )
        )`,
        'distance',
      )
      .orderBy('distance', 'ASC')
      .addOrderBy('driver.totalRides', 'DESC')
      .setParameter('lat', ride.pickupLatitude)
      .setParameter('lng', ride.pickupLongitude)
      .getMany();

    return nearbyDrivers;
  }

  async notifyDrivers(drivers: Driver[], ride: Ride): Promise<void> {  
    const alreadyNotified = ride.notifiedDriverIds || [];
    const newDrivers = drivers.filter(d => !alreadyNotified.includes(d.accountId));


    if (newDrivers.length === 0 && alreadyNotified.length > 0) {
      const connectedDrivers = alreadyNotified.filter(driverId => {

        const connectionStatus = this.rideGateway.getConnectionStatus();
        return connectionStatus.drivers > 0; 
      });
      
      if (connectedDrivers.length === 0) {
        const driversToRetry = drivers.filter(d => alreadyNotified.includes(d.accountId));
        if (driversToRetry.length > 0) {
          newDrivers.push(...driversToRetry);
        }
      }
    }

    if (newDrivers.length === 0) {
      this.logger.warn(`All drivers already notified for ride ${ride.rideId}`);
      return;
    }


    const availableDrivers = await this.filterByAvailability(newDrivers);
   

    if (availableDrivers.length === 0) {
      this.logger.warn(`No available drivers for ride ${ride.rideId}`);
      return;
    }

    const driverIds = availableDrivers.map((d) => d.accountId);
    const fullRide = await this.rideRepository.findOne({
      where: { id: ride.id },
      relations: [
        'serviceType',
        'vehicleType',
        'transmissionType',
        'userAccount',
        'userAccount.userDetail', 
        'driverAccount',
        'driverAccount.driver',
        'driverAccount.driver.license',
      ],
    });

    if (!fullRide) {
      this.logger.warn(`Ride ${ride.id} not found while notifying drivers`);
      return;
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + 150000); // 2.5 minutes
    
    for (const driverId of driverIds) {
      const notificationKey = `ride_notification:${ride.id}:${driverId}`;
      const notificationData = {
        rideId: ride.id,
        driverId,
        sentAt: now.toISOString(),
        expiresAt: expiresAt.toISOString(),
        status: 'SENT'
      };
      

      await this.cacheService.set(notificationKey, notificationData, 160);

    }
    await this.sendSmartNotifications(driverIds, fullRide);
    
    ride.notifiedDriverIds = [...alreadyNotified, ...driverIds];
    ride.lastNotificationAt = new Date();
    await this.rideRepository.save(ride);
  
    this.logger.log(`Notifications sent to ${driverIds.length} drivers for ride ${ride.rideId} (valid for 2.5 minutes)`);
  }

  private async sendSmartNotifications(
    driverAccountIds: string[],
    ride: Ride,
  ): Promise<void> {

    
    try {

      const accounts = await this.accountRepository
        .createQueryBuilder('account')
        .where('account.id IN (:...ids)', { ids: driverAccountIds })
        .andWhere('account.fcmToken IS NOT NULL')
        .andWhere('account.fcmToken != \'\'') 
        .andWhere('LENGTH(account.fcmToken) > 10') 
        .select(['account.id', 'account.fcmToken'])
        .getMany();

      const accountsWithTokens = accounts.map(a => a.id);
      const accountsWithoutTokens = driverAccountIds.filter(id => !accountsWithTokens.includes(id));
      const estimatedCommission = await this.estimateRideCommission(ride);

      
      let eligibleDrivers = 0;
      let lowBalanceDrivers = 0;
      const eligibleDriverIds: string[] = [];
      for (const account of accounts) {
        const wallet = await this.walletRepository.findOne({
          where: { accountId: account.id }
        });
        const balance = wallet ? Number(wallet.balance) : 0;
        if (balance >= estimatedCommission) {
          eligibleDrivers++;
          eligibleDriverIds.push(account.id);

          await this.firebaseService.sendNotification(
            [account.fcmToken],
            '🚗 New Ride Request',
            `${ride.pickupLocation} → ${ride.dropoffLocation} • ₹${ride.estimatedFare}`,
            {
              type: 'NEW_RIDE_REQUEST',
              rideId: ride.rideId,
              rideUuid: ride.id,
              fare: String(ride.estimatedFare),
              pickup: ride.pickupLocation,
              destination: ride.dropoffLocation,
              pickupLat: String(ride.pickupLatitude),
              pickupLng: String(ride.pickupLongitude),
              dropoffLat: String(ride.dropoffLatitude),
              dropoffLng: String(ride.dropoffLongitude),
              timeoutSeconds: '150', // 2.5 minutes
              canAccept: 'true',
              distance: String(ride.distance || 0),
              duration: String(ride.duration || 0),
              serviceType: ride.serviceType?.name || '',
              vehicleType: ride.vehicleType?.name || '',
              transmissionType: ride.transmissionType?.type || '',
              userPhone: ride.userAccount?.phoneNumber || '',
              userName: `${ride.userAccount?.userDetail?.firstName || ''} ${ride.userAccount?.userDetail?.lastName || ''}`.trim() || 'User'
            }
          );
        } else {
          // Driver cannot accept - send "ride nearby but wallet low" notification
          lowBalanceDrivers++;
          const shortfall = estimatedCommission - balance;
          const funnyMessage = getRandomFunnyMessage(balance);
          await this.firebaseService.sendNotification(
            [account.fcmToken],
            '🚗💳 Ride Nearby - Wallet Low',
            `₹${ride.estimatedFare} ride available nearby! ${funnyMessage} Recharge ₹${Math.ceil(shortfall)} to accept rides.`,
            {
              type: 'RIDE_NEARBY_WALLET_LOW',
              rideId: ride.rideId,
              fare: String(ride.estimatedFare),
              pickup: ride.pickupLocation,
              destination: ride.dropoffLocation,
              currentBalance: balance.toFixed(2),
              requiredAmount: estimatedCommission.toFixed(2),
              shortfall: shortfall.toFixed(2),
              canAccept: 'false'
            }
          );
          
          // Also send in-app notification for wallet top-up
          this.notificationsService.create({
            title: '🚗💳 Ride Nearby - Recharge Needed',
            message: `A ₹${ride.estimatedFare} ride is available nearby! Recharge ₹${Math.ceil(shortfall)} to start accepting rides.`,
            type: NotificationType.IN_APP,
            category: NotificationCategory.WALLET,
            priority: NotificationPriority.HIGH,
            userIds: [account.id],
            createdBy: 'SYSTEM'
          }).catch(() => {});

        }
      }
      if (eligibleDriverIds.length > 0) {
        const result = this.rideGateway.notifyRideToDrivers(eligibleDriverIds, ride);

      }
    } catch (error) {
      this.logger.error(`Smart notification error: ${error.message}`);
    }
  }

  private async estimateRideCommission(ride: Ride): Promise<number> {
    try {

      const commissionRule = await this.driverRepository.manager
        .createQueryBuilder()
        .select('cr')
        .from('commission_rules', 'cr')
        .where('cr.serviceTypeId = :serviceTypeId', { serviceTypeId: ride.serviceId })
        .andWhere('cr.status = :status', { status: DefaultStatus.ACTIVE })
        .getRawOne();


      const activeTaxes = await this.driverRepository.manager
        .createQueryBuilder()
        .select('tm')
        .from('tax_masters', 'tm')
        .where('tm.status = :status', { status: DefaultStatus.ACTIVE })
        .getRawMany();

      const estimatedFare = Number(ride.estimatedFare) || 0;
      let commissionAmount = 0;

      if (commissionRule) {
        const value = Number(commissionRule.value) || 0;
        commissionAmount = commissionRule.type === 'PERCENTAGE'
          ? (estimatedFare * value) / 100
          : value;
      }

      // Calculate tax on commission
      let taxAmount = 0;
      for (const tax of activeTaxes) {
        const percentage = Number(tax.percentage) || 0;
        taxAmount += (commissionAmount * percentage) / 100;
      }

      // Return only actual commission + tax (no threshold buffer)
      const totalDeduction = commissionAmount + taxAmount;
      
      return totalDeduction;
    } catch (error) {
      this.logger.error(`Commission estimation error: ${error.message}`);
      // Fallback to minimum balance if calculation fails
      return this.MIN_WALLET_BALANCE;
    }
  }


  private async filterByAvailability(drivers: Driver[]): Promise<Driver[]> {
    const availableDrivers: Driver[] = [];

    for (const driver of drivers) {
    
      const canReceive = await this.driversService.canReceiveNewBookings(driver.accountId);
      
      if (canReceive) {
        availableDrivers.push(driver);
       
      } else {
       
        this.logger.log(`Driver ${driver.accountId} skipped - currently on active ride with >30 mins remaining`);
      }
    }
    return availableDrivers;
  }

  private async filterByWalletBalance(
    drivers: Driver[],
  ): Promise<Driver[]> {
    const eligibleDrivers: Driver[] = [];

    for (const driver of drivers) {
      const wallet = await this.walletRepository.findOne({
        where: { accountId: driver.accountId },
      });

      if (wallet && Number(wallet.balance) >= this.MIN_WALLET_BALANCE) {
        eligibleDrivers.push(driver);
      } else {
        const balance = wallet ? Number(wallet.balance) : 0;
        this.logger.log(`Driver ${driver.accountId} skipped due to low balance: ₹${balance}`);
      }
    }

    return eligibleDrivers;
  }

  async findNearbyDriversWithRadius(ride: Ride, searchRadius: number): Promise<Driver[]> {
    const totalDrivers = await this.driverRepository.count();
    const onlineDrivers = await this.driverRepository.count({
      where: { activeStatus: DriverActiveStatus.ONLINE }
    });

    const verifiedOnlineDrivers = await this.driverRepository.count({
      where: { 
        activeStatus: DriverActiveStatus.ONLINE,
        isVerified: true 
      }
    });

    const driversWithLocations = await this.driverRepository
      .createQueryBuilder('driver')
      .leftJoin('driver_locations', 'location', 'location.accountId = driver.accountId')
      .where('driver.activeStatus = :status', { status: DriverActiveStatus.ONLINE })
      .andWhere('driver.isVerified = true')
      .andWhere('location.isActive = true')
      .andWhere('location.latitude IS NOT NULL')
      .andWhere('location.longitude IS NOT NULL')
      .getCount();

    const driversWithService = await this.driverRepository
      .createQueryBuilder('driver')
      .leftJoin('driver_locations', 'location', 'location.accountId = driver.accountId')
      .leftJoin('driver_services', 'ds', 'ds.driverId = driver.id')
      .where('driver.activeStatus = :status', { status: DriverActiveStatus.ONLINE })
      .andWhere('driver.isVerified = true')
      .andWhere('location.isActive = true')
      .andWhere('location.latitude IS NOT NULL')
      .andWhere('location.longitude IS NOT NULL')
      .andWhere('ds.serviceTypeId = :serviceTypeId', {
        serviceTypeId: ride.serviceId,
      })
      .getCount();
   
    
    // If no drivers with service, show available services
    if (driversWithService === 0 && driversWithLocations > 0) {
     
      const availableServices = await this.driverRepository.query(`
        SELECT DISTINCT ds."serviceTypeId", st.name as "serviceName", COUNT(d.id) as "driverCount"
        FROM drivers d
        LEFT JOIN driver_services ds ON ds."driverId" = d.id
        LEFT JOIN service_types st ON st.id = ds."serviceTypeId"
        WHERE d."activeStatus" = '${DriverActiveStatus.ONLINE}' AND d."isVerified" = true
        GROUP BY ds."serviceTypeId", st.name
        ORDER BY "driverCount" DESC
      `);

    }
    const nearbyDrivers = await this.driverRepository
      .createQueryBuilder('driver')
      .leftJoin('driver_locations', 'location', 'location.accountId = driver.accountId')
      .leftJoin('driver_services', 'ds', 'ds.driverId = driver.id')
      .leftJoinAndSelect('driver.account', 'account')
      .where('driver.activeStatus = :status', { status: DriverActiveStatus.ONLINE })
      .andWhere('driver.isVerified = true')
      .andWhere('location.isActive = true')
      .andWhere('location.latitude IS NOT NULL')
      .andWhere('location.longitude IS NOT NULL')
      .andWhere('ds.serviceTypeId = :serviceTypeId', {
        serviceTypeId: ride.serviceId,
      })
      .andWhere(
        `(
          6371 * acos(
            cos(radians(:lat)) * cos(radians(location.latitude)) *
            cos(radians(location.longitude) - radians(:lng)) +
            sin(radians(:lat)) * sin(radians(location.latitude))
          )
        ) <= :radius`,
        {
          lat: ride.pickupLatitude,
          lng: ride.pickupLongitude,
          radius: searchRadius,
        },
      )
      .addSelect(
        `(
          6371 * acos(
            cos(radians(:lat)) * cos(radians(location.latitude)) *
            cos(radians(location.longitude) - radians(:lng)) +
            sin(radians(:lat)) * sin(radians(location.latitude))
          )
        )`,
        'distance',
      )
      .orderBy('distance', 'ASC')
      .addOrderBy('driver.totalRides', 'DESC')
      .setParameter('lat', ride.pickupLatitude)
      .setParameter('lng', ride.pickupLongitude)
      .getMany();
    return nearbyDrivers;
  }

  private async getGlobalParameters(): Promise<GlobalParameter> {
    let params = await this.globalParameterRepository.findOne({
      where: { status: DefaultStatus.ACTIVE },
    });

    if (!params) {
      // Create default parameters if none exist
      params = this.globalParameterRepository.create({
        driverSearchRadius: 10,
        rideRequestTimeout: 30,
        maxWaitTime: 2,
        maxCancellationTime: 5,
        allowRideScheduling: true,
        allowRideSharing: false,
      });
    }

    return params;
  }


  async isDriverNotificationValid(rideId: string, driverId: string): Promise<boolean> {
    const notificationKey = `ride_notification:${rideId}:${driverId}`;
    const notification = await this.cacheService.get<DriverNotificationCache>(notificationKey);
    
    if (!notification) {
      return false; // Notification not found or expired
    }
    
    const expiresAt = new Date(notification.expiresAt);
    const now = new Date();
    
    // Valid for 2.5 minutes from sent time
    return now <= expiresAt && notification.status === 'SENT';
  }

  // Mark notification as responded
  async markNotificationResponded(rideId: string, driverId: string, reason?: string): Promise<void> {
    const notificationKey = `ride_notification:${rideId}:${driverId}`;
    const notification = await this.cacheService.get<DriverNotificationCache>(notificationKey);
    
    if (notification) {
      const respondedAt = new Date();
      const sentAt = new Date(notification.sentAt);
      
      notification.status = 'RESPONDED';
      notification.responseReason = reason;
      notification.respondedAt = respondedAt.toISOString();
      
      // Update cache with remaining TTL - this will stop the timeout
      await this.cacheService.set(notificationKey, notification, 35);
      
      // Track analytics for accepted/declined responses
      if (reason === 'ACCEPTED' || reason === 'DECLINED') {
        await this.driverAnalyticsService.trackDriverResponse(
          rideId,
          driverId,
          reason as 'ACCEPTED' | 'DECLINED',
          sentAt,
          respondedAt
        );
      }
      
      this.logger.log(`Driver ${driverId} responded to ride ${rideId} with: ${reason}`);
    }
  }

  // Get all notified drivers for a ride (for cleanup)
  async getNotifiedDriversForRide(rideId: string): Promise<string[]> {
    const pattern = `ride_notification:${rideId}:*`;
    const keys = await this.cacheService.getKeys(pattern);
    
    return keys.map(key => {
      const parts = key.split(':');
      return parts[parts.length - 1]; // Extract driverId from key
    });
  }

  // Track timeouts for expired notifications
  async trackExpiredNotifications(): Promise<void> {
    const pattern = 'ride_notification:*';
    const keys = await this.cacheService.getKeys(pattern);
    
    const now = new Date();
    
    for (const key of keys) {
      const notification = await this.cacheService.get<DriverNotificationCache>(key);
      
      if (notification && notification.status === 'SENT') {
        const expiresAt = new Date(notification.expiresAt);
        
        if (now > expiresAt) {
          // Mark as expired and track timeout
          notification.status = 'EXPIRED';
          await this.cacheService.set(key, notification, 35);
          
          // Track timeout analytics
          const sentAt = new Date(notification.sentAt);
          await this.driverAnalyticsService.trackDriverTimeout(
            notification.rideId,
            notification.driverId,
            sentAt
          );
        }
      }
    }
  }
}