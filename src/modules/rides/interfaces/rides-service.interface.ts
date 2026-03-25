/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Ride } from '../entities/ride.entity';
import { EstimateFareDto } from '../dto/estimate-fare.dto';
import { CancelRideDto } from '../dto/cancel-ride.dto';
import { RideHistoryQueryDto } from '../dto/ride-history-query.dto';
import { AdminRideQueryDto } from '../dto/admin-ride-query.dto';
import { UserRoles } from '../../../shared/enums/accouts.enum';

export interface IRidesService {
    estimateFare(dto: EstimateFareDto): Promise<any>;
    cancelRide(rideId: string, userId: string, userRole: UserRoles, dto: CancelRideDto): Promise<Ride>;
    getMyRide(userId: string, userRole: UserRoles): Promise<Ride | null>;
    getMyRides(userId: string, userRole: UserRoles, query: RideHistoryQueryDto): Promise<{ rides: Ride[]; total: number }>;
    getAllRidesAdmin(query: AdminRideQueryDto): Promise<{ rides: Ride[]; total: number }>;
    getRideStats(): Promise<any>;
}


