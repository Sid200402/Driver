/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Inject, Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CacheService } from '../../../core/services/cache.service';
import { MESSAGE_CODES } from '../../../shared/constants/message-codes';
import { UserRoles } from '../../../shared/enums/accouts.enum';
import { MessageType } from '../../../shared/enums/message-type.enum';
import { DefaultStatus, UserStatus } from '../../../shared/enums/status.enum';
import { EmailTemplateType } from '../../../shared/enums/email.enum';
import { CustomException } from '../../../shared/exceptions/custom.exception';
import { Account } from '../../account/entities/account.entity';
import type { IEmailService } from '../../email/interfaces/email-service.interface';
import type { ISmsService } from '../../sms-config/interfaces/sms-service.interface';
import { NotificationsService } from '../../notifications/notifications.service';
import { NotificationType, NotificationCategory, NotificationPriority, NotificationStatus } from '../../../shared/enums/notification.enum';

import type {
  AuthResult,
  IAuthenticationService,
  IPasswordService,
  ISessionService,
  ITokenService,
  TokenPair,
  TokenPayload,
} from '../interfaces/auth.interface';
import { RegisterDriverDto, RegisterUserDto, SendOtpDto, CompleteRegistrationDto, CompleteDriverRegistrationDto } from '../dto/register.dto';
import { VerifyOTPDto } from '../dto/login.dto';
import { Driver } from '../../drivers/entities/driver.entity';
import { DriverActiveStatus } from '../../../shared/enums/driver-active-status.enum';
import { UserIdGeneratorService } from '../../../shared/services/user-id-generator.service';
import { ApplicationMonitoring } from '../../application-monitoring/entities/application-monitoring.entity';
import { ApplicationStatus } from '../../../shared/enums/application-status.enum';
import { RegistrationStep } from '../../../shared/enums/registration-step.enum';
import { GlobalParameter } from '../../global-parameters/entities/global-parameter.entity';

import { UserDetail } from '../../user-details/entities/user-detail.entity';

@Injectable()
export class AuthenticationService implements IAuthenticationService {
  private readonly logger = new Logger(AuthenticationService.name);

  constructor(
    @InjectRepository(Account)
    private readonly accountRepository: Repository<Account>,
    @InjectRepository(Driver)
    private readonly driverRepository: Repository<Driver>,
    @InjectRepository(UserDetail)
    private readonly userDetailRepository: Repository<UserDetail>,
    @InjectRepository(ApplicationMonitoring)
    private readonly applicationRepository: Repository<ApplicationMonitoring>,
    @InjectRepository(GlobalParameter)
    private readonly globalParameterRepository: Repository<GlobalParameter>,
    @Inject('IPasswordService')
    private readonly passwordService: IPasswordService,
    @Inject('ITokenService')
    private readonly tokenService: ITokenService,
    @Inject('ISessionService')
    private readonly sessionService: ISessionService,
    @Inject('IEmailService')
    private readonly emailService: IEmailService,
    @Inject('ISmsService')
    private readonly smsService: ISmsService,
    private readonly cacheService: CacheService,
    private readonly userIdGeneratorService: UserIdGeneratorService,
    private readonly notificationsService: NotificationsService,
  ) { }

  private isEmail(value: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  private isPhone(value: string): boolean {
    return /^\d{10,15}$/.test(value);
  }

  private async findAccountByLoginId(loginId: string, role?: UserRoles): Promise<Account | null> {
    // First try exact loginId match
    const query = this.accountRepository.createQueryBuilder('account')
      .where('account.loginId = :loginId', { loginId });

    if (role) {
      query.andWhere('account.roles = :role', { role });
    }

    let account = await query.getOne();

    // If not found and role is specified, try role-specific loginId
    if (!account && role) {
      const roleSpecificLoginId = `${loginId}_${role}`;
      
      const roleQuery = this.accountRepository.createQueryBuilder('account')
        .where('account.loginId = :roleSpecificLoginId', { roleSpecificLoginId })
        .andWhere('account.roles = :role', { role });
      
      account = await roleQuery.getOne();
    }

    // If not found by loginId, try phoneNumber with role filter
    if (!account) {
      const phoneQuery = this.accountRepository.createQueryBuilder('account')
        .where('account.phoneNumber = :loginId', { loginId });
      
      if (role) {
        phoneQuery.andWhere('account.roles = :role', { role });
      }
      
      account = await phoneQuery.getOne();
    }

    // If still not found, try email with role filter
    if (!account) {
      const emailQuery = this.accountRepository.createQueryBuilder('account')
        .where('account.email = :loginId', { loginId });
      
      if (role) {
        emailQuery.andWhere('account.roles = :role', { role });
      }
      
      account = await emailQuery.getOne();
    }

    return account;
  }

  async authenticate(
    loginId: string,
    password: string,
    domain: string,
  ): Promise<AuthResult> {
    const account = await this.getAccount(loginId);
    this.validateAccount(account, domain);
    await this.verifyPassword(password, account.password);

    const tokens = this.generateTokens(account);
    await this.sessionService.createSession(account, tokens);

    return { account, tokens };
  }

  private async getAccount(loginId: string): Promise<Account> {
    const account = await this.accountRepository.findOne({
      select: {
        password: true,
        roles: true,
        status: true,

      },
      where: { loginId },

    });

    if (!account) {
      throw new CustomException(
        MESSAGE_CODES.AUTH_INVALID_CREDENTIALS,
        MessageType.ERROR,
      );
    }
    return account;
  }

  private validateAccount(account: Account, domain: string): void {
    // Block suspended accounts from login
    if (account.status === UserStatus.SUSPENDED) {
      throw new CustomException(
        MESSAGE_CODES.AUTH_ACCOUNT_INACTIVE,
        MessageType.ERROR,
      );
    }

    // Users must be ACTIVE
    if (account.roles === UserRoles.USER && account.status !== UserStatus.ACTIVE) {
      throw new CustomException(
        MESSAGE_CODES.AUTH_ACCOUNT_INACTIVE,
        MessageType.ERROR,
      );
    }

    // Drivers can login with PENDING, ACTIVE, or REJECT status
    // REJECT allows them to see rejection info and reupload documents
  }

  private async verifyPassword(
    password: string,
    hashedPassword: string,
  ): Promise<void> {
    const isValid = await this.passwordService.compare(
      password,
      hashedPassword,
    );
    if (!isValid) {
      throw new CustomException(
        MESSAGE_CODES.AUTH_INVALID_CREDENTIALS,
        MessageType.ERROR,
      );
    }
  }

  private generateTokens(account: Account): TokenPair {
    const payload: TokenPayload = {
      sub: account.id,
      loginId: account.loginId,
      roles: account.roles,
    };

    return {
      accessToken: this.tokenService.generateAccessToken(payload),
      refreshToken: this.tokenService.generateRefreshToken(payload),
    };
  }

  async adminLoginSendOtp(loginId: string, password: string): Promise<{ message: string }> {
    const account = await this.accountRepository.findOne({
      select: {
        id: true,
        loginId: true,
        email: true,
        password: true,
        roles: true,
        status: true,
      },
      where: { loginId },
    });

    if (!account) {
      throw new CustomException(
        MESSAGE_CODES.AUTH_INVALID_CREDENTIALS,
        MessageType.ERROR,
      );
    }

    if (![UserRoles.ADMIN, UserRoles.STAFF].includes(account.roles)) {
      throw new CustomException(
        MESSAGE_CODES.AUTH_INSUFFICIENT_PERMISSIONS,
        MessageType.ERROR,
      );
    }

    if (account.status !== UserStatus.ACTIVE) {
      throw new CustomException(
        MESSAGE_CODES.AUTH_ACCOUNT_INACTIVE,
        MessageType.ERROR,
      );
    }

    const isPasswordValid = await this.passwordService.compare(password, account.password);
    if (!isPasswordValid) {
      throw new CustomException(
        MESSAGE_CODES.AUTH_INVALID_CREDENTIALS,
        MessageType.ERROR,
      );
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    await this.cacheService.set(`admin_login_otp:${loginId}`, otp, 300);

    if (account.email) {
      this.emailService.sendLoginOTP(account.email, account.loginId, otp).catch(err => 
        this.logger.error(`Failed to send OTP email: ${err.message}`)
      );
    }

    return { message: 'OTP sent to your registered email address' };
  }

  async adminLoginVerifyOtp(loginId: string, otp: string): Promise<{ account: Account; tokens: TokenPair }> {
    const cachedOTP = await this.cacheService.get(`admin_login_otp:${loginId}`);

    if (!cachedOTP || cachedOTP !== otp) {
      throw new CustomException(
        MESSAGE_CODES.AUTH_OTP_INVALID,
        MessageType.ERROR,
      ); 
    }

    const account = await this.accountRepository.findOne({
      where: { loginId },
    });

    if (!account) {
      throw new CustomException(
        MESSAGE_CODES.AUTH_ACCOUNT_NOT_FOUND,
        MessageType.ERROR,
      );
    }

    const tokens = this.generateTokens(account);
    await this.sessionService.createSession(account, tokens);
    await this.cacheService.del(`admin_login_otp:${loginId}`);

    return { account, tokens };
  }

  async userSendOtp(dto: SendOtpDto): Promise<{ message: string }> {
    const existingAccount = await this.findAccountByLoginId(dto.phoneNumber, UserRoles.USER);
    
    // Block suspended and deleted accounts from getting OTP
    if (existingAccount) {
      if (existingAccount.status === UserStatus.SUSPENDED) {
        throw new CustomException(
          { code: 'ACCOUNT_SUSPENDED', message: 'Your account has been suspended. Please contact support for assistance.' },
          MessageType.ERROR,
        );
      }

      // Check if account is in deletion grace period (30 days)
      if (existingAccount.status === UserStatus.DELETED) {
        if (existingAccount.deletionRequestedAt) {
          const daysSinceDeletion = Math.floor(
            (new Date().getTime() - new Date(existingAccount.deletionRequestedAt).getTime()) / (1000 * 60 * 60 * 24)
          );

          if (daysSinceDeletion > 30) {
            // Past 30 days - cannot recover
            throw new CustomException(
              { code: 'ACCOUNT_DELETED', message: 'Your account has been permanently deleted. We cannot onboard you again.' },
              MessageType.ERROR,
            );
          }
          // Within 30 days - allow OTP to proceed for account recovery
        } else {
          // Deleted without grace period
          throw new CustomException(
            { code: 'ACCOUNT_DELETED', message: 'Your account has been deleted. We cannot onboard you again.' },
            MessageType.ERROR,
          );
        }
      }

      if (existingAccount.status !== UserStatus.ACTIVE) {
        throw new CustomException(
          MESSAGE_CODES.AUTH_ACCOUNT_INACTIVE,
          MessageType.ERROR,
        );
      }
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    await this.cacheService.set(`user_otp:${dto.phoneNumber}`, otp, 300);
    await this.smsService.sendOtp(dto.phoneNumber, otp);
    
    return { message: 'OTP sent to your phone number' };
  }

  async userVerifyOtp(dto: VerifyOTPDto): Promise<{ message: string; tokens: TokenPair; latest: boolean }> {
    // Handle default user with static OTP first
    if (dto.loginId === '9999999999' && dto.otp === '135628') {
      const existingAccount = await this.findAccountByLoginId('9999999999', UserRoles.USER);
      
      if (existingAccount) {
        // Update device info if provided
        if (dto.deviceId) existingAccount.deviceId = dto.deviceId;
        if (dto.fcmToken) existingAccount.fcmToken = dto.fcmToken;
        const account = await this.accountRepository.save(existingAccount);
        
        const tokens = this.generateTokens(account);
        await this.sessionService.createSession(account, tokens);
        
        return {
          message: 'Login successful (Default User)',
          tokens,
          latest: account.latest
        };
      }
    }
    
    // Normal OTP verification
    const cachedOTP = await this.cacheService.get(`user_otp:${dto.loginId}`);

    if (!cachedOTP || cachedOTP !== dto.otp) {
      throw new CustomException(
        MESSAGE_CODES.AUTH_OTP_INVALID,
        MessageType.ERROR,
      );
    }

    let account: Account;
    const existingAccount = await this.findAccountByLoginId(dto.loginId, UserRoles.USER);

    if (!existingAccount) {
      // Check if this phone/email exists for DRIVER role
      const driverAccount = await this.findAccountByLoginId(dto.loginId, UserRoles.DRIVER);
      
      try {
        const userId = await this.userIdGeneratorService.generateUserId(UserRoles.USER);
        
        // Validate generated userId
        if (!userId || userId.includes('NaN') || userId.includes('undefined')) {
          this.logger.error('Invalid userId generated for user:', userId);
          throw new CustomException(
            { code: 'USER_ID_GENERATION_FAILED', message: 'Failed to generate valid user ID' },
            MessageType.ERROR,
          );
        }
        
        this.logger.log('Generated user userId:', userId);
        
        // Create role-specific loginId to avoid unique constraint conflicts
        // If phone exists for driver, make loginId unique by adding role suffix
        let finalLoginId = dto.loginId;
        if (driverAccount) {
          finalLoginId = `${dto.loginId}_USER`;
        }
        
        const accountData = {
          loginId: finalLoginId,
          userId,
          phoneNumber: dto.loginId, // Keep original phone number
          roles: UserRoles.USER,
          status: UserStatus.ACTIVE,
          deviceId: dto.deviceId,
          fcmToken: dto.fcmToken,
          latest: true,
        };
        
        account = await this.accountRepository.save(
          this.accountRepository.create(accountData)
        );

        const userDetailData = {
          accountId: account.id,
          totalRides: 0,
        };
        
        await this.userDetailRepository.save(
          this.userDetailRepository.create(userDetailData)
        );
      } catch (error) {
        // If it's a duplicate key error, try to find the existing account
        if (error.code === '23505' || error.message?.includes('duplicate key')) {
          const existingAccountAfterError = await this.findAccountByLoginId(dto.loginId, UserRoles.USER);
          if (existingAccountAfterError) {
            account = existingAccountAfterError;
          } else {
            throw new CustomException(
              { code: 'ACCOUNT_CREATION_FAILED', message: 'Failed to create account due to duplicate data. Please try again.' },
              MessageType.ERROR,
            );
          }
        } else {
          throw error;
        }
      }
    } else {
      // Block suspended accounts
      if (existingAccount.status === UserStatus.SUSPENDED) {
        throw new CustomException(
          { code: 'ACCOUNT_SUSPENDED', message: 'Your account has been suspended. Please contact support for assistance.' },
          MessageType.ERROR,
        );
      }

      // Check if account is in deletion grace period (30 days)
      if (existingAccount.status === UserStatus.DELETED && existingAccount.deletionRequestedAt) {
        const daysSinceDeletion = Math.floor(
          (new Date().getTime() - new Date(existingAccount.deletionRequestedAt).getTime()) / (1000 * 60 * 60 * 24)
        );

        if (daysSinceDeletion <= 30) {
          // Recover account
          existingAccount.status = UserStatus.ACTIVE;
          existingAccount.deletionReason = null;
          existingAccount.deletionNotes = null;
          existingAccount.deletionRequestedAt = null;
          await this.accountRepository.save(existingAccount);

          // Send recovery email
          const userDetail = await this.userDetailRepository.findOne({ where: { accountId: existingAccount.id } });
          const name = userDetail?.firstName || 'User';
          if (existingAccount.email) {
            this.emailService.sendTemplateEmail(
              EmailTemplateType.ACCOUNT_RECOVERED,
              existingAccount.email,
              { name }
            ).catch(() => {});
          }

          // Send notification
          await this.notificationsService.create({
            title: 'Welcome Back!',
            message: 'Your account has been recovered successfully',
            type: NotificationType.PUSH,
            category: NotificationCategory.SYSTEM,
            priority: NotificationPriority.HIGH,
            userIds: [existingAccount.id],
          });
        } else {
          // Past 30 days - cannot recover
          throw new CustomException(
            { code: 'ACCOUNT_DELETED', message: 'Your account has been permanently deleted. We cannot onboard you again.' },
            MessageType.ERROR,
          );
        }
      } else if (existingAccount.status === UserStatus.DELETED) {
        // Deleted without grace period
        throw new CustomException(
          { code: 'ACCOUNT_DELETED', message: 'Your account has been deleted. We cannot onboard you again.' },
          MessageType.ERROR,
        );
      }

      // Check if user completed registration
      const userDetail = await this.userDetailRepository.findOne({ where: { accountId: existingAccount.id } });
      if (userDetail && userDetail.firstName) {
        existingAccount.latest = false; // Registration complete
      } else {
        existingAccount.latest = true; // Needs to complete registration
      }

      if (dto.deviceId) existingAccount.deviceId = dto.deviceId;
      if (dto.fcmToken) existingAccount.fcmToken = dto.fcmToken;
      
      account = await this.accountRepository.save(existingAccount);
    }

    const tokens = this.generateTokens(account);
    await this.sessionService.createSession(account, tokens);
    await this.cacheService.del(`user_otp:${dto.loginId}`);

    return {
      message: 'Login successful',
      tokens,
      latest: account.latest,
    };
  }


  async userCompleteRegistration(accountId: string, registerDto: CompleteRegistrationDto): Promise<{ message: string }> {
    const account = await this.accountRepository.findOne({ where: { id: accountId } });

    if (!account) {
      throw new CustomException(
        MESSAGE_CODES.AUTH_ACCOUNT_NOT_FOUND,
        MessageType.ERROR,
      );
    }

    // Handle email update with role-based uniqueness check
    if (registerDto.email && registerDto.email !== account.email) {
      // Check if email exists for same role
      const existingEmailAccount = await this.accountRepository.findOne({
        where: { email: registerDto.email, roles: UserRoles.USER }
      });
      
      if (existingEmailAccount && existingEmailAccount.id !== accountId) {
        throw new CustomException(
          { code: 'EMAIL_ALREADY_EXISTS', message: 'This email is already registered for a user account.' },
          MessageType.ERROR,
        );
      }
      
      account.email = registerDto.email;
    }
    
    if (registerDto.deviceId) account.deviceId = registerDto.deviceId;
    if (registerDto.fcmToken) account.fcmToken = registerDto.fcmToken;
    account.latest = false;
    await this.accountRepository.save(account);

    let userDetail = await this.userDetailRepository.findOne({ where: { accountId } });
    
    if (userDetail) {
      if (registerDto.firstName) userDetail.firstName = registerDto.firstName;
      if (registerDto.middleName) userDetail.middleName = registerDto.middleName;
      if (registerDto.lastName) userDetail.lastName = registerDto.lastName;
      if (registerDto.dateOfBirth) userDetail.dateOfBirth = new Date(registerDto.dateOfBirth);
      if (registerDto.gender) userDetail.gender = registerDto.gender as any;
    } else {
      userDetail = this.userDetailRepository.create({
        accountId,
        firstName: registerDto.firstName,
        middleName: registerDto.middleName,
        lastName: registerDto.lastName,
        dateOfBirth: registerDto.dateOfBirth ? new Date(registerDto.dateOfBirth) : undefined,
        gender: registerDto.gender as any,
      });
    }

    await this.userDetailRepository.save(userDetail);

    // Create notification for admin
    const adminIds = await this.getAdminUserIds();
    await this.notificationsService.create({
      title: 'New User Registered',
      message: `User ${registerDto.firstName} ${registerDto.lastName} completed registration`,
      body: `Phone: ${account.phoneNumber}, Email: ${account.email || 'N/A'}`,
      type: NotificationType.IN_APP,
      category: NotificationCategory.SYSTEM,
      priority: NotificationPriority.NORMAL,
      userIds: adminIds,
      status: NotificationStatus.PENDING,
    });

    const cacheKeys = await this.cacheService.getKeys('user*');
    await Promise.all(cacheKeys.map(key => this.cacheService.del(key)));

    return { message: 'Registration completed successfully' };
  }

  async driverSendOtp(dto: SendOtpDto): Promise<{ message: string }> {
    const existingDriverAccount = await this.findAccountByLoginId(dto.phoneNumber, UserRoles.DRIVER);
    
    // Block suspended and deleted accounts from getting OTP
    if (existingDriverAccount) {
      if (existingDriverAccount.status === UserStatus.SUSPENDED) {
        throw new CustomException(
          { code: 'ACCOUNT_SUSPENDED', message: 'Your account has been suspended. Please contact support for assistance.' },
          MessageType.ERROR,
        );
      }

      // Check if account is in deletion grace period (30 days)
      if (existingDriverAccount.status === UserStatus.DELETED) {
        if (existingDriverAccount.deletionRequestedAt) {
          const daysSinceDeletion = Math.floor(
            (new Date().getTime() - new Date(existingDriverAccount.deletionRequestedAt).getTime()) / (1000 * 60 * 60 * 24)
          );

          if (daysSinceDeletion > 30) {
            // Past 30 days - cannot recover
            throw new CustomException(
              { code: 'ACCOUNT_DELETED', message: 'Your account has been permanently deleted. We cannot onboard you again.' },
              MessageType.ERROR,
            );
          }
          // Within 30 days - allow OTP to proceed for account recovery
        } else {
          // Deleted without grace period
          throw new CustomException(
            { code: 'ACCOUNT_DELETED', message: 'Your account has been deleted. We cannot onboard you again.' },
            MessageType.ERROR,
          );
        }
      }
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const cacheKey = `driver_otp:${dto.phoneNumber}`;
    
    await this.cacheService.set(cacheKey, otp, 300);
    await this.smsService.sendOtp(dto.phoneNumber, otp);
    
    return { message: 'OTP sent to your phone number' };
  }

  async driverVerifyOtp(dto: VerifyOTPDto): Promise<{ message: string; tokens: TokenPair; latest: boolean }> {
    // Handle default driver with static OTP first
    if (dto.loginId === '8888888888' && dto.otp === '246810') {
      const existingAccount = await this.findAccountByLoginId('8888888888', UserRoles.DRIVER);
      
      if (existingAccount) {
        // Update device info if provided
        if (dto.deviceId) existingAccount.deviceId = dto.deviceId;
        if (dto.fcmToken) existingAccount.fcmToken = dto.fcmToken;
        const account = await this.accountRepository.save(existingAccount);
        
        const tokens = this.generateTokens(account);
        await this.sessionService.createSession(account, tokens);
        
        return {
          message: 'Login successful (Default Driver)',
          tokens,
          latest: account.latest
        };
      }
    }
    
    // Normal OTP verification
    const cacheKey = `driver_otp:${dto.loginId}`;
    const cachedOTP = await this.cacheService.get(cacheKey);

    if (!cachedOTP) {
      throw new CustomException(
        MESSAGE_CODES.AUTH_OTP_INVALID,
        MessageType.ERROR,
      );
    }
    
    if (cachedOTP !== dto.otp) {
      throw new CustomException(
        MESSAGE_CODES.AUTH_OTP_INVALID,
        MessageType.ERROR,
      );
    }

    let account = await this.findAccountByLoginId(dto.loginId, UserRoles.DRIVER);

    if (!account) {
      // Check if this phone/email exists for USER role
      const userAccount = await this.findAccountByLoginId(dto.loginId, UserRoles.USER);
      
      const userId = await this.userIdGeneratorService.generateUserId(UserRoles.DRIVER);
      
      // Validate generated userId
      if (!userId || userId.includes('NaN') || userId.includes('undefined')) {
        this.logger.error('Invalid userId generated for driver:', userId);
        throw new CustomException(
          { code: 'USER_ID_GENERATION_FAILED', message: 'Failed to generate valid user ID' },
          MessageType.ERROR,
        );
      }
      
      this.logger.log('Generated driver userId:', userId);
      
      // Generate secure password with better error handling
      let password: string;
      try {
        const part1 = Math.random().toString(36).slice(-8);
        const part2 = Math.random().toString(36).toUpperCase().slice(-2);
        password = part1 + part2;
        
        // Validate password doesn't contain NaN
        if (password.includes('NaN') || password.length < 6) {
          throw new Error('Invalid password generated');
        }
      } catch (error) {
        // Fallback password generation using timestamp
        const timestamp = Date.now().toString();
        password = timestamp.slice(-8) + 'DR';
      }

      // Create role-specific loginId to avoid unique constraint conflicts
      let finalLoginId = dto.loginId;
      if (userAccount) {
        finalLoginId = `${dto.loginId}_DRIVER`;
      }

      account = this.accountRepository.create({
        loginId: finalLoginId,
        userId,
        phoneNumber: dto.loginId, // Keep original phone number
        roles: UserRoles.DRIVER,
        status: UserStatus.PENDING,
        password: await this.passwordService.hash(password),
        deviceId: dto.deviceId,
        fcmToken: dto.fcmToken,
        latest: true,
      });
      account = await this.accountRepository.save(account);

      const driver = this.driverRepository.create({
        accountId: account.id,
        name: '',
        activeStatus: DriverActiveStatus.OFFLINE,
        isVerified: false,
        termsAccepted: true,
      });
      await this.driverRepository.save(driver);

      const application = new ApplicationMonitoring();
      application.driverId = driver.id;
      application.accountId = account.id;
      application.status = ApplicationStatus.PENDING;
      application.registrationStep = RegistrationStep.OTP_VERIFIED;
      await this.applicationRepository.save(application);
    } else {
      // Block suspended accounts
      if (account.status === UserStatus.SUSPENDED) {
        throw new CustomException(
          { code: 'ACCOUNT_SUSPENDED', message: 'Your account has been suspended. Please contact support for assistance.' },
          MessageType.ERROR,
        );
      }

      // Check if account is in deletion grace period (30 days)
      if (account.status === UserStatus.DELETED && account.deletionRequestedAt) {
        const daysSinceDeletion = Math.floor(
          (new Date().getTime() - new Date(account.deletionRequestedAt).getTime()) / (1000 * 60 * 60 * 24)
        );

        if (daysSinceDeletion <= 30) {
          // Recover account - restore to previous verified state
          const driver = await this.driverRepository.findOne({ where: { accountId: account.id } });
          
          // If driver was verified before deletion, restore to ACTIVE + verified
          // Otherwise, restore to PENDING for re-verification
          if (driver && driver.isVerified) {
            account.status = UserStatus.ACTIVE;
            driver.activeStatus = DriverActiveStatus.OFFLINE;
            driver.isVerified = true;
          } else {
            account.status = UserStatus.PENDING;
            if (driver) {
              driver.activeStatus = DriverActiveStatus.OFFLINE;
            }
          }
          
          account.deletionReason = null;
          account.deletionNotes = null;
          account.deletionRequestedAt = null;
          await this.accountRepository.save(account);
          
          if (driver) {
            await this.driverRepository.save(driver);
          }

          // Send recovery email
          const driverName = driver?.name || 'Driver';
          if (account.email) {
            this.emailService.sendTemplateEmail(
              EmailTemplateType.ACCOUNT_RECOVERED,
              account.email,
              { name: driverName }
            ).catch(() => {});
          }

          // Send notification
          await this.notificationsService.create({
            title: 'Welcome Back!',
            message: 'Your account has been recovered successfully',
            type: NotificationType.PUSH,
            category: NotificationCategory.SYSTEM,
            priority: NotificationPriority.HIGH,
            userIds: [account.id],
          });
        } else {
          // Past 30 days - cannot recover
          throw new CustomException(
            { code: 'ACCOUNT_DELETED', message: 'Your account has been permanently deleted. We cannot onboard you again.' },
            MessageType.ERROR,
          );
        }
      } else if (account.status === UserStatus.DELETED) {
        // Deleted without grace period
        throw new CustomException(
          { code: 'ACCOUNT_DELETED', message: 'Your account has been deleted. We cannot onboard you again.' },
          MessageType.ERROR,
        );
      }

      // Check application status to determine latest flag
      const driver = await this.driverRepository.findOne({ where: { accountId: account.id } });
      if (driver) {
        const application = await this.applicationRepository.findOne({
          where: { driverId: driver.id },
          order: { createdAt: 'DESC' }
        });
        
        // If application is approved, set latest to false (registration complete)
        if (application && application.status === ApplicationStatus.APPROVED) {
          account.latest = false;
        } else {
          account.latest = true;
        }
      }

      if (dto.deviceId) account.deviceId = dto.deviceId;
      if (dto.fcmToken) account.fcmToken = dto.fcmToken;
      await this.accountRepository.save(account);
    }

    const tokens = this.generateTokens(account);
    await this.sessionService.createSession(account, tokens);
    await this.cacheService.del(`driver_otp:${dto.loginId}`);

    return {
      message: 'Login successful',
      tokens,
      latest: account.latest,
    };
  }

  async loginWithGoogle(idToken: string, deviceId?: string, fcmToken?: string): Promise<AuthResult> {
    // TODO: Implement Google token verification
    throw new CustomException(
      MESSAGE_CODES.FEATURE_NOT_IMPLEMENTED,
      MessageType.ERROR,
    );
  }

  async loginWithFacebook(accessToken: string, deviceId?: string, fcmToken?: string): Promise<AuthResult> {
    // TODO: Implement Facebook token verification
    throw new CustomException(
      MESSAGE_CODES.FEATURE_NOT_IMPLEMENTED,
      MessageType.ERROR,
    );
  }

  async verifyOTPAndLogin(phoneNumber: string, otp: string, deviceId?: string, fcmToken?: string): Promise<AuthResult> {
    return this.verifyLoginOTP(phoneNumber, otp, UserRoles.USER, deviceId, fcmToken);
  }

  async sendLoginOTP(phoneNumber: string, role: UserRoles): Promise<{ message: string }> {
    const account = await this.findAccountByLoginId(phoneNumber, role);

    if (!account) {
      throw new CustomException(
        MESSAGE_CODES.AUTH_ACCOUNT_NOT_FOUND,
        MessageType.ERROR,
      );
    }

    // Block suspended and deleted accounts
    if (account.status === UserStatus.SUSPENDED) {
      throw new CustomException(
        { code: 'ACCOUNT_SUSPENDED', message: 'Your account has been suspended. Please contact support for assistance.' },
        MessageType.ERROR,
      );
    }

    if (account.status === UserStatus.DELETED) {
      throw new CustomException(
        { code: 'ACCOUNT_DELETED', message: 'Your account has been deleted. We cannot onboard you again.' },
        MessageType.ERROR,
      );
    }

    if (role === UserRoles.USER && account.status !== UserStatus.ACTIVE) {
      throw new CustomException(
        MESSAGE_CODES.AUTH_ACCOUNT_INACTIVE,
        MessageType.ERROR,
      );
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const cacheKey = role === UserRoles.USER ? `user_login_otp:${phoneNumber}` : `driver_login_otp:${phoneNumber}`;
    await this.cacheService.set(cacheKey, otp, 300);
    await this.smsService.sendOtp(phoneNumber, otp);

    return { message: 'OTP sent to your phone number' };
  }

  async verifyLoginOTP(phoneNumber: string, otp: string, role: UserRoles, deviceId?: string, fcmToken?: string): Promise<AuthResult> {
    const cacheKey = role === UserRoles.USER ? `user_login_otp:${phoneNumber}` : `driver_login_otp:${phoneNumber}`;
    const cachedOTP = await this.cacheService.get(cacheKey);

    if (!cachedOTP || cachedOTP !== otp) {
      throw new CustomException(
        MESSAGE_CODES.AUTH_OTP_INVALID,
        MessageType.ERROR,
      );
    }

    const account = await this.findAccountByLoginId(phoneNumber, role);

    if (!account) {
      throw new CustomException(
        MESSAGE_CODES.AUTH_ACCOUNT_NOT_FOUND,
        MessageType.ERROR,
      );
    }

    if (deviceId) account.deviceId = deviceId;
    if (fcmToken) account.fcmToken = fcmToken;
    await this.accountRepository.save(account);

    const tokens = this.generateTokens(account);
    await this.sessionService.createSession(account, tokens);
    await this.cacheService.del(cacheKey);

    return { account, tokens };
  }

  async getCurrentUserProfile(accountId: string): Promise<any> {
    const account = await this.accountRepository.findOne({
      where: { id: accountId },
      relations: ['userDetail', 'driver'],
    });

    if (!account) {
      throw new CustomException(
        MESSAGE_CODES.AUTH_ACCOUNT_NOT_FOUND,
        MessageType.ERROR,
      );
    }

    const profileCompletion = this.calculateProfileCompletion(account);

    return {
      id: account.id,
      userId: account.userId,
      loginId: account.loginId,
      email: account.email,
      phoneNumber: account.phoneNumber,
      roles: account.roles,
      status: account.status,
      userSegment: account.userSegment,
      sessionValid: true,
      profileCompletion,
      userDetail: account.userDetail,
      driver: account.driver,
    };
  }

  async checkEmailExists(email: string): Promise<{ exists: boolean; role?: UserRoles; message: string }> {
    try {
      const existingAccount = await this.accountRepository.findOne({
        where: { email },
        select: ['id', 'email', 'roles', 'status']
      });

      if (existingAccount) {
        let message = 'Email is already registered';
        
        if (existingAccount.status === UserStatus.SUSPENDED) {
          message = 'Email is already registered (Account is suspended)';
        } else if (existingAccount.status === UserStatus.DELETED) {
          message = 'Email is already registered (Account is deleted)';
        }

        return {
          exists: true,
          role: existingAccount.roles,
          message
        };
      }

      return {
        exists: false,
        message: 'Email is available for registration'
      };

    } catch (error) {
      this.logger.error(`Error checking email existence: ${error.message}`);
      throw new CustomException(
        { code: 'EMAIL_CHECK_FAILED', message: 'Failed to validate email. Please try again.' },
        MessageType.ERROR,
      );
    }
  }

  private async getAdminUserIds(): Promise<string[]> {
    const admins = await this.accountRepository.find({
      where: { roles: UserRoles.ADMIN, status: UserStatus.ACTIVE },
      select: ['id'],
    });
    return admins.map(admin => admin.id);
  }

  private calculateProfileCompletion(account: Account): number {
    const fields: string[] = [];

    if (account.roles === UserRoles.USER && account.userDetail) {
      fields.push('firstName', 'lastName', 'email', 'gender', 'dateOfBirth');
      const completed = fields.filter(f => account.userDetail[f]).length;
      return Math.round((completed / fields.length) * 100);
    }

    if (account.roles === UserRoles.DRIVER && account.driver) {
      fields.push('firstName', 'lastName', 'dateOfBirth', 'gender', 'address', 'cityId');
      const completed = fields.filter(f => account.driver[f]).length;
      return Math.round((completed / fields.length) * 100);
    }

    return 0;
  }
}


