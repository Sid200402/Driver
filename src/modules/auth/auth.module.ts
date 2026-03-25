/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Account } from '../account/entities/account.entity';
import { Driver } from '../drivers/entities/driver.entity';
import { UserDetail } from '../user-details/entities/user-detail.entity';
import { ApplicationMonitoring } from '../application-monitoring/entities/application-monitoring.entity';
import { GlobalParameter } from '../global-parameters/entities/global-parameter.entity';

import { EmailModule } from '../email/email.module';
import { SmsConfigModule } from '../sms-config/sms-config.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { AuthController } from './auth.controller';
import { Session } from './entities/session.entity';
import { AuthenticationService } from './services/authentication.service';
import { LogoutService } from './services/logout.service';
import { PasswordResetService } from './services/password-reset.service';
import { PasswordService } from './services/password.service';
import { SessionService } from './services/session.service';
import { TokenService } from './services/token.service';
import { SessionCleanupService } from './services/session-cleanup.service';
import { UserIdGeneratorService } from '../../shared/services/user-id-generator.service';
import { CacheService } from '../../core/services/cache.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([Account, Session, Driver, UserDetail, ApplicationMonitoring, GlobalParameter]),
    EmailModule,
    SmsConfigModule,
    NotificationsModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        secret: configService.getOrThrow('JWT_SECRET'),
        signOptions: { expiresIn: '365d' },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [AuthController],
  providers: [
    { provide: 'IAuthenticationService', useClass: AuthenticationService },
    { provide: 'ITokenService', useClass: TokenService },
    { provide: 'ISessionService', useClass: SessionService },
    { provide: 'IPasswordService', useClass: PasswordService },
    { provide: 'ILogoutService', useClass: LogoutService },
    PasswordResetService,
    SessionService,
    TokenService,
    SessionCleanupService,
    UserIdGeneratorService,
    CacheService,
  ],
  exports: [JwtModule],
})
// eslint-disable-next-line @typescript-eslint/no-extraneous-class
export class AuthModule {}


