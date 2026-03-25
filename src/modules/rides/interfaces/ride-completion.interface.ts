/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Ride } from '../entities/ride.entity';

export interface IRideCompletionService {
  completeRide(rideId: string, driverId: string, checks: { keyChecked: boolean; parseChecked: boolean; parkedChecked: boolean }): Promise<Ride>;
}
