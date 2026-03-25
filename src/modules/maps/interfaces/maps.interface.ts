/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

export interface ICoordinates {
  lat: number;
  lng: number;
}

export interface IDistanceMatrixResult {
  distance: number;
  duration: number;
}

export interface IDirectionsResult {
  distance: number;
  duration: number;
  polyline: string;
}

export interface IGeocodeResult {
  lat: number;
  lng: number;
  formattedAddress: string;
}

export interface IReverseGeocodeResult {
  address: string;
  city: string;
  state: string;
}

export interface IAutosuggestResult {
  eLoc: string;
  placeName: string;
  placeAddress: string;
  type: string;
  latitude?: number;
  longitude?: number;
}

export interface IETAResult {
  durationInMinutes: number;
  distanceInKm: number;
}

export interface IMapsService {
  getDistanceMatrix(origins: ICoordinates[], destinations: ICoordinates[]): Promise<IDistanceMatrixResult[]>;
  getDirections(origin: ICoordinates, destination: ICoordinates): Promise<IDirectionsResult>;
  geocode(address: string): Promise<IGeocodeResult>;
  reverseGeocode(coordinates: ICoordinates): Promise<IReverseGeocodeResult>;
  autosuggest(query: string, location?: ICoordinates): Promise<IAutosuggestResult[]>;
  calculateETA(origin: ICoordinates, destination: ICoordinates): Promise<IETAResult>;
  isPointInCircle(point: ICoordinates, center: ICoordinates, radiusKm: number): boolean;
  isPointInPolygon(point: ICoordinates, polygon: ICoordinates[]): boolean;
}
