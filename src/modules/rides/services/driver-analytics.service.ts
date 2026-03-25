/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Injectable, Logger } from '@nestjs/common';
import { CacheService } from '../../../core/services/cache.service';

export interface DriverResponseAnalytics {
  driverId: string;
  totalRequests: number;
  acceptedRequests: number;
  declinedRequests: number;
  timeoutRequests: number;
  averageResponseTime: number; // in seconds
  lastResponseTime?: number;
  acceptanceRate: number; // percentage
  timeoutRate: number; // percentage
  lastUpdated: string;
}

export interface ResponseTimeEntry {
  rideId: string;
  driverId: string;
  sentAt: string;
  respondedAt: string;
  responseTime: number; // in seconds
  action: 'ACCEPTED' | 'DECLINED' | 'TIMEOUT';
}

@Injectable()
export class DriverAnalyticsService {
  private readonly logger = new Logger(DriverAnalyticsService.name);
  private readonly ANALYTICS_TTL = 7 * 24 * 60 * 60; // 7 days

  constructor(
    private readonly cacheService: CacheService,
  ) {}

  // Track driver response (accept/decline)
  async trackDriverResponse(
    rideId: string,
    driverId: string,
    action: 'ACCEPTED' | 'DECLINED',
    sentAt: Date,
    respondedAt: Date
  ): Promise<void> {
    const responseTime = Math.round((respondedAt.getTime() - sentAt.getTime()) / 1000);
    
    const responseEntry: ResponseTimeEntry = {
      rideId,
      driverId,
      sentAt: sentAt.toISOString(),
      respondedAt: respondedAt.toISOString(),
      responseTime,
      action
    };

    // Store individual response entry
    const responseKey = `driver_response:${rideId}:${driverId}`;
    await this.cacheService.set(responseKey, responseEntry, this.ANALYTICS_TTL);

    // Update driver analytics
    await this.updateDriverAnalytics(driverId, responseEntry);

    this.logger.log(`Driver ${driverId} ${action.toLowerCase()} ride ${rideId} in ${responseTime}s`);
  }

  // Track driver timeout (no response)
  async trackDriverTimeout(rideId: string, driverId: string, sentAt: Date): Promise<void> {
    const timeoutAt = new Date();
    const responseTime = Math.round((timeoutAt.getTime() - sentAt.getTime()) / 1000);
    
    const responseEntry: ResponseTimeEntry = {
      rideId,
      driverId,
      sentAt: sentAt.toISOString(),
      respondedAt: timeoutAt.toISOString(),
      responseTime,
      action: 'TIMEOUT'
    };

    // Store timeout entry
    const responseKey = `driver_response:${rideId}:${driverId}`;
    await this.cacheService.set(responseKey, responseEntry, this.ANALYTICS_TTL);

    // Update driver analytics
    await this.updateDriverAnalytics(driverId, responseEntry);

    this.logger.log(`Driver ${driverId} timed out on ride ${rideId} after ${responseTime}s`);
  }

  // Get driver analytics
  async getDriverAnalytics(driverId: string): Promise<DriverResponseAnalytics | null> {
    const analyticsKey = `driver_analytics:${driverId}`;
    return await this.cacheService.get<DriverResponseAnalytics>(analyticsKey);
  }

  // Get drivers with high timeout rates
  async getHighTimeoutDrivers(minRequests: number = 10, minTimeoutRate: number = 50): Promise<DriverResponseAnalytics[]> {
    const pattern = 'driver_analytics:*';
    const keys = await this.cacheService.getKeys(pattern);
    
    const highTimeoutDrivers: DriverResponseAnalytics[] = [];
    
    for (const key of keys) {
      const analytics = await this.cacheService.get<DriverResponseAnalytics>(key);
      if (analytics && 
          analytics.totalRequests >= minRequests && 
          analytics.timeoutRate >= minTimeoutRate) {
        highTimeoutDrivers.push(analytics);
      }
    }
    
    // Sort by timeout rate descending
    return highTimeoutDrivers.sort((a, b) => b.timeoutRate - a.timeoutRate);
  }

  // Get drivers with low acceptance rates
  async getLowAcceptanceDrivers(minRequests: number = 10, maxAcceptanceRate: number = 30): Promise<DriverResponseAnalytics[]> {
    const pattern = 'driver_analytics:*';
    const keys = await this.cacheService.getKeys(pattern);
    
    const lowAcceptanceDrivers: DriverResponseAnalytics[] = [];
    
    for (const key of keys) {
      const analytics = await this.cacheService.get<DriverResponseAnalytics>(key);
      if (analytics && 
          analytics.totalRequests >= minRequests && 
          analytics.acceptanceRate <= maxAcceptanceRate) {
        lowAcceptanceDrivers.push(analytics);
      }
    }
    
    // Sort by acceptance rate ascending
    return lowAcceptanceDrivers.sort((a, b) => a.acceptanceRate - b.acceptanceRate);
  }

  // Get average response times across all drivers
  async getGlobalResponseTimeStats(): Promise<{
    averageAcceptTime: number;
    averageDeclineTime: number;
    averageTimeoutTime: number;
    totalResponses: number;
  }> {
    const pattern = 'driver_analytics:*';
    const keys = await this.cacheService.getKeys(pattern);
    
    let totalAcceptTime = 0;
    let totalDeclineTime = 0;
    let totalTimeoutTime = 0;
    let acceptCount = 0;
    let declineCount = 0;
    let timeoutCount = 0;
    
    for (const key of keys) {
      const analytics = await this.cacheService.get<DriverResponseAnalytics>(key);
      if (analytics) {
        // This is simplified - in real implementation, you'd track separate averages
        totalAcceptTime += analytics.averageResponseTime * analytics.acceptedRequests;
        totalDeclineTime += analytics.averageResponseTime * analytics.declinedRequests;
        totalTimeoutTime += analytics.averageResponseTime * analytics.timeoutRequests;
        
        acceptCount += analytics.acceptedRequests;
        declineCount += analytics.declinedRequests;
        timeoutCount += analytics.timeoutRequests;
      }
    }
    
    return {
      averageAcceptTime: acceptCount > 0 ? Math.round(totalAcceptTime / acceptCount) : 0,
      averageDeclineTime: declineCount > 0 ? Math.round(totalDeclineTime / declineCount) : 0,
      averageTimeoutTime: timeoutCount > 0 ? Math.round(totalTimeoutTime / timeoutCount) : 30, // Default timeout
      totalResponses: acceptCount + declineCount + timeoutCount
    };
  }

  // Suggest optimal timeout duration based on analytics
  async suggestOptimalTimeout(): Promise<{ suggestedTimeout: number; reasoning: string }> {
    const stats = await this.getGlobalResponseTimeStats();
    
    // Calculate 90th percentile response time (simplified)
    const avgResponseTime = (stats.averageAcceptTime + stats.averageDeclineTime) / 2;
    const suggestedTimeout = Math.max(15, Math.min(45, Math.round(avgResponseTime * 1.5)));
    
    let reasoning = `Based on ${stats.totalResponses} responses, `;
    reasoning += `average response time is ${avgResponseTime}s. `;
    reasoning += `Suggested timeout: ${suggestedTimeout}s (1.5x average with 15-45s bounds)`;
    
    return { suggestedTimeout, reasoning };
  }

  // Private method to update driver analytics
  private async updateDriverAnalytics(driverId: string, responseEntry: ResponseTimeEntry): Promise<void> {
    const analyticsKey = `driver_analytics:${driverId}`;
    let analytics = await this.cacheService.get<DriverResponseAnalytics>(analyticsKey);
    
    if (!analytics) {
      analytics = {
        driverId,
        totalRequests: 0,
        acceptedRequests: 0,
        declinedRequests: 0,
        timeoutRequests: 0,
        averageResponseTime: 0,
        acceptanceRate: 0,
        timeoutRate: 0,
        lastUpdated: new Date().toISOString()
      };
    }
    
    // Update counters
    analytics.totalRequests++;
    
    switch (responseEntry.action) {
      case 'ACCEPTED':
        analytics.acceptedRequests++;
        break;
      case 'DECLINED':
        analytics.declinedRequests++;
        break;
      case 'TIMEOUT':
        analytics.timeoutRequests++;
        break;
    }
    
    // Update average response time (running average)
    const totalResponseTime = (analytics.averageResponseTime * (analytics.totalRequests - 1)) + responseEntry.responseTime;
    analytics.averageResponseTime = Math.round(totalResponseTime / analytics.totalRequests);
    
    // Update rates
    analytics.acceptanceRate = Math.round((analytics.acceptedRequests / analytics.totalRequests) * 100);
    analytics.timeoutRate = Math.round((analytics.timeoutRequests / analytics.totalRequests) * 100);
    
    // Update timestamps
    analytics.lastResponseTime = responseEntry.responseTime;
    analytics.lastUpdated = new Date().toISOString();
    
    // Save updated analytics
    await this.cacheService.set(analyticsKey, analytics, this.ANALYTICS_TTL);
  }
}