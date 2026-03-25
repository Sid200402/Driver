/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

export interface ILocationUpdate {
  rideId: string;
  driverId: string;
  latitude: number;
  longitude: number;
  speed?: number;
  bearing?: number;
  accuracy?: number;
  timestamp: Date;
}

export interface IRideTrackingData {
  rideId: string;
  status: string;
  currentLocation: {
    latitude: number;
    longitude: number;
    timestamp: Date;
  };
  driver: {
    id: string;
    name: string;
    phone: string;
    rating: number;
  };
  route: {
    polyline: string;
    distance: number;
    duration: number;
  };
  eta: {
    minutes: number;
    distance: number;
  };
}

export interface IActiveRideCache {
  rideId: string;
  driverId: string;
  userId: string;
  status: string;
  latitude: number;
  longitude: number;
  lastUpdate: number;
}
