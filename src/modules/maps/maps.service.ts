/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance } from 'axios';
import {
  IMapsService,
  ICoordinates,
  IDistanceMatrixResult,
  IDirectionsResult,
  IGeocodeResult,
  IReverseGeocodeResult,
  IAutosuggestResult,
  IETAResult,
} from './interfaces/maps.interface';

@Injectable()
export class MapsService implements IMapsService {
  private readonly logger = new Logger(MapsService.name);
  private readonly apiKey: string;
  private readonly clientId: string;
  private readonly clientSecret: string;
  private readonly baseUrl = 'https://apis.mapmyindia.com/advancedmaps/v1';
  private readonly routeBaseUrl = 'https://apis.mappls.com/advancedmaps/v1';
  private readonly httpClient: AxiosInstance;
  private readonly routeClient: AxiosInstance;

  constructor(private readonly configService: ConfigService) {
    this.apiKey = this.configService.get<string>('MAPMYINDIA_API_KEY') || '21b8aa5fdcd963cc29dd28305987730f';
    this.clientId = this.configService.get<string>('MAPMYINDIA_CLIENT_ID') || '96dHZVzsAuve4xdZ6n_0Pa_3LMYF4JeOoSffHY59B1oMOv4Me7wlcP4Ts3uNCXo8Nl4S8Ff4Pq8XWSH6-f5xIQ==';
    this.clientSecret = this.configService.get<string>('MAPMYINDIA_CLIENT_SECRET') || 'lrFxI-iSEg9n3hCaXsIgxNkEjuIJOw567BHbjcHeGfTe7uIyPlu1IzK3_XfgmMThtm6iFOioKFP7hPaFmqByqE4Xm9NfasJF';
    
    this.httpClient = axios.create({ baseURL: this.baseUrl });
    this.routeClient = axios.create({ baseURL: this.routeBaseUrl });
  }

  async getDistanceMatrix(
    origins: ICoordinates[],
    destinations: ICoordinates[],
  ): Promise<IDistanceMatrixResult[]> {
    try {
      const center = `${origins[0].lat},${origins[0].lng}`;
      const pts = destinations.map(d => `${d.lat},${d.lng}`).join(';');

      const response = await this.httpClient.get(`/${this.apiKey}/distance_matrix/driving/${center};${pts}`, {
        params: {
          rtype: 1,
          region: 'ind',
        },
      });

      const results: IDistanceMatrixResult[] = [];
      const distances = response.data.results?.distances?.[0] || [];
      const durations = response.data.results?.durations?.[0] || [];

      distances.forEach((distance: number, index: number) => {
        results.push({
          distance: distance * 1000,
          duration: durations[index] || 0,
        });
      });

      return results;
    } catch (error) {
      this.logger.error('Distance Matrix API error:', error.response?.data || error.message);
      throw error;
    }
  }

  async getDirections(
    origin: ICoordinates,
    destination: ICoordinates,
  ): Promise<IDirectionsResult> {
    try {
      const coords = `${origin.lng},${origin.lat};${destination.lng},${destination.lat}`;
      const response = await this.routeClient.get(
        `/${this.apiKey}/route_adv/driving/${coords}`,
        {
          params: {
            geometries: 'polyline',
            overview: 'full',
            steps: false,
            rtype: 0,
          },
        }
      );

      const route = response.data.routes?.[0];
      if (!route) {
        throw new Error('No route found');
      }

      return {
        distance: route.distance || 0,
        duration: route.duration || 0,
        polyline: route.geometry || '',
      };
    } catch (error) {
      this.logger.error('Directions API error:', error.response?.data || error.message);
      throw error;
    }
  }

  async getDirectionsWithTraffic(
    origin: ICoordinates,
    destination: ICoordinates,
  ): Promise<IDirectionsResult> {
    try {
      const coords = `${origin.lng},${origin.lat};${destination.lng},${destination.lat}`;
      const response = await this.routeClient.get(
        `/${this.apiKey}/route_traffic/driving/${coords}`,
        {
          params: {
            geometries: 'polyline',
            overview: 'full',
            steps: false,
          },
        }
      );

      const route = response.data.routes?.[0];
      if (!route) {
        throw new Error('No route found');
      }

      return {
        distance: route.distance || 0,
        duration: route.duration || 0,
        polyline: route.geometry || '',
      };
    } catch (error) {
      this.logger.warn('Traffic route failed, falling back to standard route');
      return this.getDirections(origin, destination);
    }
  }

  async geocode(address: string): Promise<IGeocodeResult> {
    try {
      const response = await this.httpClient.get(`/${this.apiKey}/geocode`, {
        params: {
          address,
        },
      });

      const result = response.data.copResults?.[0];

      return {
        lat: parseFloat(result?.latitude) || 0,
        lng: parseFloat(result?.longitude) || 0,
        formattedAddress: result?.formatted_address || address,
      };
    } catch (error) {
      this.logger.error('Geocoding API error:', error.response?.data || error.message);
      throw error;
    }
  }

  async reverseGeocode(coordinates: ICoordinates): Promise<IReverseGeocodeResult> {
    try {
      const response = await this.httpClient.get(`/${this.apiKey}/rev_geocode`, {
        params: {
          lat: coordinates.lat,
          lng: coordinates.lng,
        },
      });

      const result = response.data.results?.[0];

      return {
        address: result?.formatted_address || '',
        city: result?.city || '',
        state: result?.state || '',
      };
    } catch (error) {
      this.logger.error('Reverse Geocoding API error:', error.response?.data || error.message);
      throw error;
    }
  }

  async autosuggest(query: string, location?: ICoordinates): Promise<IAutosuggestResult[]> {
    try {
      const params: any = { query };
      if (location) {
        params.location = `${location.lat},${location.lng}`;
      }

      const response = await this.httpClient.get(`/${this.apiKey}/autosuggest/json`, { params });

      const results: IAutosuggestResult[] = [];
      const suggestions = response.data.suggestedLocations || [];

      suggestions.forEach((item: any) => {
        results.push({
          eLoc: item.eLoc,
          placeName: item.placeName,
          placeAddress: item.placeAddress,
          type: item.type,
          latitude: item.latitude,
          longitude: item.longitude,
        });
      });

      return results;
    } catch (error) {
      this.logger.error('Autosuggest API error:', error.response?.data || error.message);
      return [];
    }
  }

  async calculateETA(origin: ICoordinates, destination: ICoordinates): Promise<IETAResult> {
    try {
      const coords = `${origin.lng},${origin.lat};${destination.lng},${destination.lat}`;
      const response = await this.routeClient.get(
        `/${this.apiKey}/route_eta/driving/${coords}`,
        { params: { geometries: 'polyline' } }
      );

      const route = response.data.routes?.[0];
      if (route) {
        return {
          durationInMinutes: Math.round(route.duration / 60),
          distanceInKm: Math.round((route.distance / 1000) * 100) / 100,
        };
      }
    } catch (error) {
      this.logger.warn('ETA API failed, using fallback calculation');
    }

    const distance = this.calculateHaversineDistance(origin, destination);
    return {
      durationInMinutes: Math.round((distance / 40) * 60),
      distanceInKm: distance,
    };
  }

  isPointInCircle(point: ICoordinates, center: ICoordinates, radiusKm: number): boolean {
    const distance = this.calculateHaversineDistance(point, center);
    return distance <= radiusKm;
  }

  isPointInPolygon(point: ICoordinates, polygon: ICoordinates[]): boolean {
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const xi = polygon[i].lat, yi = polygon[i].lng;
      const xj = polygon[j].lat, yj = polygon[j].lng;
      const intersect = ((yi > point.lng) !== (yj > point.lng)) &&
        (point.lat < (xj - xi) * (point.lng - yi) / (yj - yi) + xi);
      if (intersect) inside = !inside;
    }
    return inside;
  }

  private calculateHaversineDistance(point1: ICoordinates, point2: ICoordinates): number {
    const R = 6371;
    const dLat = this.toRad(point2.lat - point1.lat);
    const dLon = this.toRad(point2.lng - point1.lng);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRad(point1.lat)) *
        Math.cos(this.toRad(point2.lat)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c * 100) / 100;
  }

  private toRad(degrees: number): number {
    return degrees * (Math.PI / 180);
  }

  private generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}
