/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { CacheModule } from '@nestjs/cache-manager';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';

// Core modules
import { CoreModule } from './core/core.module';
import { SharedModule } from './shared/shared.module';
import { GlobalCacheModule } from './core/cache.module';

// Configuration
import { CacheConfig } from './config/cache.config';
import { DatabaseConfig } from './config/database.config';
import { JwtConfig } from './config/jwt.config';
import { ThrottlerConfig } from './config/throttler.config';

// Feature modules

import { AccountPermissionsModule } from './modules/account-perms/account-permissions.module';
import { AccountModule } from './modules/account/account.module';
import { AuthModule } from './modules/auth/auth.module';
import { BankDetailsModule } from './modules/bank-details/bank-details.module';
import { CommissionMasterModule } from './modules/commission-master/commission-master.module';
import { CategoryModule } from './modules/category/category.module';
import { CityModule } from './modules/city/city.module';
import { ContactUsHistoryModule } from './modules/contact-us-history/contact-us-history.module';

import { CountryModule } from './modules/country/country.module';
import { DesignationsModule } from './modules/designations/designations.module';
import { EmailModule } from './modules/email/email.module';
import { SmsConfigModule } from './modules/sms-config/sms-config.module';
import { EnquiryListModule } from './modules/enquiry-list/enquiry-list.module';
import { FeedbacksModule } from './modules/feedbacks/feedbacks.module';
import { GlobalParametersModule } from './modules/global-parameters/global-parameters.module';
import { LoginHistoryModule } from './modules/login-history/login-history.module';
import { NewsLettersModule } from './modules/news-letters/news-letters.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { PagesModule } from './modules/pages/pages.module';
import { PasswordHistoryModule } from './modules/password-history/password-history.module';
import { PaymentHistoryModule } from './modules/payment-history/payment-history.module';
import { ServiceTypesModule } from './modules/service-types/service-types.module';
import { SettingsModule } from './modules/settings/settings.module';
import { SlidersModule } from './modules/sliders/sliders.module';
import { StaffDetailsModule } from './modules/staff-details/staff-details.module';
import { StateModule } from './modules/state/state.module';
import { SubCategoryModule } from './modules/sub-category/sub-category.module';

import { UploadsModule } from './modules/uploads/uploads.module';
import { UserDetailsModule } from './modules/user-details/user-details.module';
import { DriversModule } from './modules/drivers/drivers.module';
import { ApplicationMonitoringModule } from './modules/application-monitoring/application-monitoring.module';
import { RidesModule } from './modules/rides/rides.module';
import { TaxMasterModule } from './modules/tax-master/tax-master.module';
import { TransmissionTypeModule } from './modules/transmission-type/transmission-type.module';
import { SerialNumberModule } from './modules/serial-number/serial-number.module';
import { EmergencyConfigModule } from './modules/emergency-config/emergency-config.module';
import { VehicleTypesModule } from './modules/vehicle-types/vehicle-types.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { PaymentSettingsModule } from './modules/payment-settings/payment-settings.module';
import { PaymentGatewayModule } from './modules/payment-gateway/payment-gateway.module';
import { ZoneModule } from './modules/zone/zone.module';
import { MaintenanceModule } from './modules/maintenance/maintenance.module';
import { PromoCodeModule } from './modules/promo-code/promo-code.module';
import { CarCompanyModule } from './modules/car-company/car-company.module';
import { WalletModule } from './modules/wallet/wallet.module';
import { SurgePricingModule } from './modules/surge-pricing/surge-pricing.module';
import { WalletThresholdModule } from './modules/wallet-threshold/wallet-threshold.module';
import { FaqModule } from './modules/faq/faq.module';
import { FaqCategoryModule } from './modules/faq-category/faq-category.module';
import { BannersModule } from './modules/banners/banners.module';
import { BannerCategoriesModule } from './modules/banner-categories/banner-categories.module';
import { PincodeModule } from './modules/pincode/pincode.module';
import { DriverLocationsModule } from './modules/driver-locations/driver-locations.module';
import { LiveDashboardModule } from './modules/live-dashboard/live-dashboard.module';
import { LiveTrackingModule } from './modules/live-tracking/live-tracking.module';
import { WebsocketModule } from './modules/websocket/websocket.module';
import { RideTrackingModule } from './modules/ride-tracking/ride-tracking.module';
import { RideRatingsModule } from './modules/ride-ratings/ride-ratings.module';
import { ReportsModule } from './modules/reports/reports.module';

/**
 * Root Application Module - Module Pattern
 * Implements Dependency Injection and Separation of Concerns
 * Uses Configuration Pattern for environment-specific settings
 */
@Module({
  imports: [
    // Configuration module - Singleton pattern for app-wide config
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env.local', '.env'],
      cache: true, // Cache configuration for performance
    }),

    // Database module - Repository pattern with TypeORM
    TypeOrmModule.forRootAsync({
      useClass: DatabaseConfig,
    }) as never,

    // Cache module - Strategy pattern for different cache stores
    CacheModule.registerAsync({
      useClass: CacheConfig,
      isGlobal: true,
    } as never),

    // Rate limiting - Throttling pattern for API protection
    ThrottlerModule.forRootAsync({
      useClass: ThrottlerConfig,
    } as never),

    // JWT module - Token-based authentication
    JwtModule.registerAsync({
      useClass: JwtConfig,
      global: true,
    } as never),

    // Passport module for authentication strategies
    PassportModule.register({ defaultStrategy: 'jwt' } as never),

    // Schedule module for cron jobs
    ScheduleModule.forRoot(),

    // Core infrastructure modules
    CoreModule,
    SharedModule,
    GlobalCacheModule,

    // Feature modules - Modular architecture
    AuthModule,
    AccountModule,
    AccountPermissionsModule,
    SettingsModule,

    PagesModule,
    UserDetailsModule,
    StaffDetailsModule,
    BankDetailsModule,
    SlidersModule,
    PaymentHistoryModule,
    ContactUsHistoryModule,
    EnquiryListModule,
    NewsLettersModule,
    NotificationsModule,
    LoginHistoryModule,
    DesignationsModule,
    EmailModule,
    SmsConfigModule,
    UploadsModule,
    CategoryModule,
    SubCategoryModule,

    CountryModule,
    StateModule,
    CityModule,

    FeedbacksModule,
    GlobalParametersModule,
    CommissionMasterModule,
    PasswordHistoryModule,
    ServiceTypesModule,
    DriversModule,
    ApplicationMonitoringModule,
    RidesModule,
    TaxMasterModule,
    TransmissionTypeModule,
    SerialNumberModule,
    EmergencyConfigModule,
    VehicleTypesModule,
    DashboardModule,
    PaymentSettingsModule,
    PaymentGatewayModule,
    ZoneModule,
    MaintenanceModule,
    PromoCodeModule,
    CarCompanyModule,
    WalletModule,
    SurgePricingModule,
    WalletThresholdModule,
    FaqModule,
    FaqCategoryModule,
    BannersModule,
    BannerCategoriesModule,
    PincodeModule,
    DriverLocationsModule,
    LiveDashboardModule,
    LiveTrackingModule,
    WebsocketModule,
    RideTrackingModule,
    RideRatingsModule,
    ReportsModule,
  ],
})

export class AppModule { }


