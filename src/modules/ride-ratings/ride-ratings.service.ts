/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable, HttpStatus, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RideRating } from './entities/ride-rating.entity';
import { Ride } from '../rides/entities/ride.entity';
import { Driver } from '../drivers/entities/driver.entity';
import { UserDetail } from '../user-details/entities/user-detail.entity';
import { CreateRideRatingDto, RatingQueryDto, UserRatingStatsDto, RideRatingDetailsDto } from './dto';
import { CustomException } from '../../shared/exceptions/custom.exception';
import { MESSAGE_CODES } from '../../shared/constants/message-codes';
import { MessageType } from '../../shared/enums/message-type.enum';
import { RideStatus } from '../../shared/enums/ride-status.enum';
import { UserRoles } from '../../shared/enums/accouts.enum';

@Injectable()
export class RideRatingsService {
  constructor(
    @InjectRepository(RideRating)
    private readonly rideRatingRepository: Repository<RideRating>,
    @InjectRepository(Ride)
    private readonly rideRepository: Repository<Ride>,
    @InjectRepository(Driver)
    private readonly driverRepository: Repository<Driver>,
    @InjectRepository(UserDetail)
    private readonly userDetailRepository: Repository<UserDetail>,
  ) {}

  async rateDriver(userId: string, rideId: string, dto: CreateRideRatingDto): Promise<RideRating> {
    const ride = await this.rideRepository.findOne({
      where: { id: rideId },
      relations: ['driverAccount'],
    });

    if (!ride) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND
      );
    }

    if (ride.userAccountId !== userId) {
      throw new CustomException(
        MESSAGE_CODES.FORBIDDEN,
        MessageType.ERROR,
        HttpStatus.FORBIDDEN
      );
    }

    if (ride.status !== RideStatus.COMPLETED) {
      throw new BadRequestException('Can only rate completed rides');
    }

    if (!ride.driverAccountId) {
      throw new BadRequestException('No driver assigned to this ride');
    }

    if (ride.isRatedByUser) {
      throw new BadRequestException('You have already rated this ride');
    }

    const rating = this.rideRatingRepository.create({
      rideId,
      ratedByAccountId: userId,
      ratedToAccountId: ride.driverAccountId,
      rating: dto.rating,
      feedback: dto.feedback,
    });

    const savedRating = await this.rideRatingRepository.save(rating);

    ride.isRatedByUser = true;
    await this.rideRepository.save(ride);

    await this.updateDriverRating(ride.driverAccountId);

    return savedRating;
  }

  async rateUser(driverAccountId: string, rideId: string, dto: CreateRideRatingDto): Promise<RideRating> {
    const ride = await this.rideRepository.findOne({
      where: { id: rideId },
      relations: ['userAccount'],
    });

    if (!ride) {
      throw new CustomException(
        MESSAGE_CODES.NOT_FOUND,
        MessageType.ERROR,
        HttpStatus.NOT_FOUND
      );
    }

    if (ride.driverAccountId !== driverAccountId) {
      throw new CustomException(
        MESSAGE_CODES.FORBIDDEN,
        MessageType.ERROR,
        HttpStatus.FORBIDDEN
      );
    }

    if (ride.status !== RideStatus.COMPLETED) {
      throw new BadRequestException('Can only rate completed rides');
    }

    if (ride.isRatedByDriver) {
      throw new BadRequestException('You have already rated this ride');
    }

    const rating = this.rideRatingRepository.create({
      rideId,
      ratedByAccountId: driverAccountId,
      ratedToAccountId: ride.userAccountId,
      rating: dto.rating,
      feedback: dto.feedback,
    });

    const savedRating = await this.rideRatingRepository.save(rating);

    ride.isRatedByDriver = true;
    await this.rideRepository.save(ride);

    await this.updateUserRating(ride.userAccountId);

    return savedRating;
  }

  async getRideRatings(rideId: string): Promise<RideRatingDetailsDto> {
    const ratings = await this.rideRatingRepository.find({
      where: { rideId },
      relations: ['ratedBy', 'ratedTo'],
    });

    const userRating = ratings.find(r => r.ratedBy.roles === UserRoles.USER);
    const driverRating = ratings.find(r => r.ratedBy.roles === UserRoles.DRIVER);

    return {
      userRating: userRating ? {
        id: userRating.id,
        rideId: userRating.rideId,
        rating: userRating.rating,
        feedback: userRating.feedback,
        createdAt: userRating.createdAt,
      } : undefined,
      driverRating: driverRating ? {
        id: driverRating.id,
        rideId: driverRating.rideId,
        rating: driverRating.rating,
        feedback: driverRating.feedback,
        createdAt: driverRating.createdAt,
      } : undefined,
    };
  }

  async getUserRatingStats(accountId: string): Promise<UserRatingStatsDto> {
    const ratings = await this.rideRatingRepository.find({
      where: { ratedToAccountId: accountId },
    });

    const totalRatings = ratings.length;
    const averageRating = totalRatings > 0 
      ? ratings.reduce((sum, r) => sum + r.rating, 0) / totalRatings 
      : 0;

    const ratingCounts = {
      fiveStarCount: ratings.filter(r => r.rating >= 4.5).length,
      fourStarCount: ratings.filter(r => r.rating >= 3.5 && r.rating < 4.5).length,
      threeStarCount: ratings.filter(r => r.rating >= 2.5 && r.rating < 3.5).length,
      twoStarCount: ratings.filter(r => r.rating >= 1.5 && r.rating < 2.5).length,
      oneStarCount: ratings.filter(r => r.rating < 1.5).length,
    };

    return {
      averageRating: Math.round(averageRating * 10) / 10,
      totalRatings,
      ...ratingCounts,
    };
  }

  async getUserRatings(accountId: string, query: RatingQueryDto) {
    const { page = 1, limit = 10, minRating, maxRating, fromDate, toDate } = query;
    
    const queryBuilder = this.rideRatingRepository
      .createQueryBuilder('rating')
      .leftJoinAndSelect('rating.ratedBy', 'ratedBy')
      .leftJoinAndSelect('rating.ride', 'ride')
      .where('rating.ratedToAccountId = :accountId', { accountId })
      .orderBy('rating.createdAt', 'DESC');

    if (minRating) {
      queryBuilder.andWhere('rating.rating >= :minRating', { minRating });
    }

    if (maxRating) {
      queryBuilder.andWhere('rating.rating <= :maxRating', { maxRating });
    }

    if (fromDate) {
      queryBuilder.andWhere('rating.createdAt >= :fromDate', { fromDate });
    }

    if (toDate) {
      queryBuilder.andWhere('rating.createdAt <= :toDate', { toDate });
    }

    const [ratings, total] = await queryBuilder
      .skip((page - 1) * limit)
      .take(limit)
      .getManyAndCount();

    return {
      data: ratings,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  private async updateDriverRating(driverAccountId: string): Promise<void> {
    const driver = await this.driverRepository.findOne({
      where: { accountId: driverAccountId },
    });

    if (!driver) return;

    const result = await this.rideRatingRepository
      .createQueryBuilder('rating')
      .select('AVG(rating.rating)', 'avgRating')
      .where('rating.ratedToAccountId = :driverAccountId', { driverAccountId })
      .getRawOne();

    const avgRating = result?.avgRating ? parseFloat(result.avgRating) : 0;

    driver.rating = Math.round(avgRating * 10) / 10;
    await this.driverRepository.save(driver);
  }

  private async updateUserRating(userAccountId: string): Promise<void> {
    const userDetail = await this.userDetailRepository.findOne({
      where: { accountId: userAccountId },
    });

    if (!userDetail) return;

    const result = await this.rideRatingRepository
      .createQueryBuilder('rating')
      .select('AVG(rating.rating)', 'avgRating')
      .where('rating.ratedToAccountId = :userAccountId', { userAccountId })
      .getRawOne();

    const avgRating = result?.avgRating ? parseFloat(result.avgRating) : 0;

    userDetail.rating = Math.round(avgRating * 10) / 10;
    await this.userDetailRepository.save(userDetail);
  }
}
