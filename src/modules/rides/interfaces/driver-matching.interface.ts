/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Driver } from '../../drivers/entities/driver.entity';
import { Ride } from '../entities/ride.entity';

export interface IDriverMatchingService {
  findNearbyDrivers(ride: Ride): Promise<Driver[]>;
  notifyDrivers(drivers: Driver[], ride: Ride): Promise<void>;
}
