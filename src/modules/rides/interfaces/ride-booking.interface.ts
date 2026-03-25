/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Ride } from '../entities/ride.entity';
import { BookRideDto } from '../dto/book-ride.dto';

export interface IRideBookingService {
  bookRide(userId: string, dto: BookRideDto): Promise<Ride>;
}
