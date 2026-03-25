import { HttpStatus, Injectable, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CacheService } from '../../core/services/cache.service';
import { QueryBuilderService, QueryConfig } from '../../core/services/query-builder.service';
import { PaginatedResult } from '../../core/interfaces/paginated-result.interface';
import { MESSAGE_CODES } from '../../shared/constants/message-codes';
import { UserRoles } from '../../shared/enums/accouts.enum';
import { MessageType } from '../../shared/enums/message-type.enum';
import { UserStatus } from '../../shared/enums/status.enum';
import { UserSegmentType } from '../../shared/enums/promo-code.enum';
import { CustomException } from '../../shared/exceptions/custom.exception';
import { Driver } from '../drivers/entities/driver.entity';
import { DriverService } from '../drivers/entities/driver-service.entity';
import { UserDetail } from '../user-details/entities/user-detail.entity';
import { ApplicationMonitoring } from '../application-monitoring/entities/application-monitoring.entity';
import { ApplicationStatus } from '../../shared/enums/application-status.enum';
import { DefaultStatus } from '../../shared/enums/status.enum';
import { GlobalParameter } from '../global-parameters/entities/global-parameter.entity';
import { Wallet } from '../wallet/entities/wallet.entity';
import { StaffDetail } from '../staff-details/entities/staff-detail.entity';
import { AccountPermission } from '../account-perms/entities/account-perms.entity';
import { Menu } from '../account-perms/entities/menu.entity';
import { Permission } from '../account-perms/entities/permission.entity';
import { PermissionType } from '../../shared/enums/permissions.enum';
import { Designation } from '../designations/entities/designation.entity';
import { DesignationPermission } from '../designations/entities/designation-permission.entity';
import { Session } from '../auth/entities/session.entity';
import { StaffAuditLog } from './entities/staff-audit-log.entity';
import { AccountQueryDto } from './dto/account-query.dto';
import { UpdateAccountDto, UpdateAccountByUserDto } from './dto/account-update.dto';
import { CreateUserDto } from './dto/create-user.dto';
import { Account } from './entities/account.entity';
import { DriverActiveStatus } from '../../shared/enums/driver-active-status.enum';
import { RideStatus } from '../../shared/enums/ride-status.enum';
import { UserIdGeneratorService } from '../../shared/services/user-id-generator.service';
import * as bcrypt from 'bcrypt';
import { UpdateDriverDetailsDto, UpdateDriverProfileDto } from './dto/user-driver-update.dto';
import { CreateDriverDto } from './dto/CreateDriver.dto';
import { DriverLocation } from '../driver-locations/entities/driver-location.entity';
import { IAccountsService } from './interfaces/accounts-service.interface';
import { LiveDashboardService } from '../live-dashboard/live-dashboard.service';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType, NotificationCategory, NotificationPriority } from '../../shared/enums/notification.enum';
import { EmailService } from '../email/email.service';
import { EmailTemplateType } from '../../shared/enums/email.enum';
import { FirebaseService } from '../../core/services/firebase.service';
import { ISettingsService } from '../settings/interfaces/settings-service.interface';
import { generateIdCardBothSides, generateIdCardCombined, IdCardBothSidesResult } from '../../shared/utils/id-card.util';
import { Setting } from '../settings/entities/setting.entity';

@Injectable()
export class AccountService implements IAccountsService {

  private readonly queryConfig: QueryConfig<Account> = {
    alias: 'account',
    searchFields: ['loginId', 'email', 'phoneNumber'],
    sortableFields: ['loginId', 'createdAt', 'updatedAt', 'status', 'userId'],
    defaultSortField: 'userId',
    joins: [
      { relation: 'account.userDetail', alias: 'userDetail', type: 'left' },
      { relation: 'account.driver', alias: 'driver', type: 'left' },
    ],
    customFilters: (qb, query: AccountQueryDto) => {
      if (query.roles) {
        qb.andWhere('account.roles = :roles', { roles: query.roles });
      }
      if (query.status) {
        qb.andWhere('account.status = :status', { status: query.status });
      }
      if (query.isVerified !== undefined) {
        qb.andWhere('driver.isVerified = :isVerified', { isVerified: query.isVerified });
      }
      if (query.search) {
        qb.andWhere(
          `(account.loginId LIKE :search 
          OR account.email LIKE :search 
          OR userDetail.firstName LIKE :search 
          OR userDetail.lastName LIKE :search)`,
          { search: `%${query.search}%` },
        );
      }
    },
  };

  constructor(
    @InjectRepository(Account)
    private readonly accountRepository: Repository<Account>,
    @InjectRepository(UserDetail)
    private readonly userDetailRepository: Repository<UserDetail>,
    @InjectRepository(Driver)
    private readonly driverRepository: Repository<Driver>,
    @InjectRepository(DriverService)
    private readonly driverServiceRepository: Repository<DriverService>,
    @InjectRepository(ApplicationMonitoring)
    private readonly applicationRepository: Repository<ApplicationMonitoring>,
    @InjectRepository(GlobalParameter)
    private readonly globalParameterRepository: Repository<GlobalParameter>,
    @InjectRepository(Wallet)
    private readonly walletRepository: Repository<Wallet>,
    @InjectRepository(DriverLocation)
    private readonly driverLocationRepository: Repository<DriverLocation>,
    @InjectRepository(StaffDetail)
    private readonly staffDetailRepository: Repository<StaffDetail>,
    @InjectRepository(AccountPermission)
    private readonly accountPermissionRepository: Repository<AccountPermission>,
    @InjectRepository(Menu)
    private readonly menuRepository: Repository<Menu>,
    @InjectRepository(Permission)
    private readonly permissionRepository: Repository<Permission>,
    @InjectRepository(Designation)
    private readonly designationRepository: Repository<Designation>,
    @InjectRepository(DesignationPermission)
    private readonly designationPermissionRepository: Repository<DesignationPermission>,
    @InjectRepository(Session)
    private readonly sessionRepository: Repository<Session>,
    @InjectRepository(StaffAuditLog)
    private readonly staffAuditLogRepository: Repository<StaffAuditLog>,
    @InjectRepository(Setting)
    private readonly settingRepository: Repository<Setting>,
    private readonly userIdGeneratorService: UserIdGeneratorService,
    private readonly cacheService: CacheService,
    private readonly queryBuilderService: QueryBuilderService,
    private readonly liveDashboardService: LiveDashboardService,
    private readonly notificationsService: NotificationsService,
    private readonly emailService: EmailService,
    private readonly firebaseService: FirebaseService,
    @Inject('ISettingsService')
    private readonly settingsService: ISettingsService,
  ) { }

  async createStaff(dto: any) {
    console.log('=== STAFF CREATION STARTED ===');
    console.log('Email:', dto.email);
    console.log('Name:', `${dto.firstName} ${dto.lastName}`);
    
    const existing = await this.accountRepository.findOne({
      where: [
        { phoneNumber: dto.phone },
        { email: dto.email },
      ],
    });

    if (existing) {
      if (existing.phoneNumber === dto.phone) {
        throw new CustomException(
          { code: 'PHONE_EXISTS', message: 'Phone number already registered' },
          MessageType.ERROR,
          HttpStatus.CONFLICT
        );
      }
      throw new CustomException(MESSAGE_CODES.USER_ALREADY_EXISTS, MessageType.ERROR, HttpStatus.CONFLICT);
    }

    const userId = await this.userIdGeneratorService.generateUserId(UserRoles.STAFF);
    
    // Validate generated userId
    if (!userId || userId.includes('NaN') || userId.includes('undefined')) {
      console.error('Invalid userId generated for staff:', userId);
      throw new CustomException(
        { code: 'USER_ID_GENERATION_FAILED', message: 'Failed to generate valid user ID' },
        MessageType.ERROR,
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
    
    // Generate random password
    const generatedPassword = this.generateRandomPassword();
    const password = await bcrypt.hash(generatedPassword, 10);

    console.log('Generated User ID:', userId);
    console.log('Generated Password:', generatedPassword);

    const account = await this.accountRepository.save(
      this.accountRepository.create({
        loginId: dto.email,
        userId,
        email: dto.email,
        phoneNumber: dto.phone,
        password,
        roles: UserRoles.STAFF,
        status: UserStatus.ACTIVE,
        createdBy: dto.createdBy,
      }),
    );

    console.log('Account created with ID:', account.id);

    const staffDetail = this.staffDetailRepository.create({
      accountId: account.id,
      firstName: dto.firstName,
      middleName: dto.middleName,
      lastName: dto.lastName,
      email: dto.email,
      phone: dto.phone,
      alternatePhone: dto.alternatePhone,
      dateOfBirth: dto.dateOfBirth,
      gender: dto.gender,
      address: dto.address,
      city: dto.city,
      state: dto.state,
      zipCode: dto.zipCode,
      country: dto.country,
      profilePicture: dto.profilePicture,
      employeeId: dto.employeeId,
      joiningDate: dto.joiningDate,
      salary: dto.salary,
      designationId: dto.designationId,
      createdBy: dto.createdBy,
    });
    await this.staffDetailRepository.save(staffDetail);

    // Auto-assign permissions from designation if available
    if (dto.designationId) {
      const designationPermissions = await this.designationPermissionRepository.find({
        where: { designationId: dto.designationId, status: true },
      });

      if (designationPermissions.length > 0) {
        const permissions = designationPermissions.map(dp =>
          this.accountPermissionRepository.create({
            accountId: account.id,
            menuId: dp.menuId,
            permissionId: dp.permissionId,
            status: dp.status,
            createdBy: dto.createdBy,
          })
        );
        await this.accountPermissionRepository.save(permissions);
      }
    } else {
      // Fallback: assign default READ permissions if no designation
      const menus = await this.menuRepository.find({ where: { status: DefaultStatus.ACTIVE } });
      const readPermission = await this.permissionRepository.findOne({ where: { name: PermissionType.READ } });

      if (readPermission && menus.length > 0) {
        const permissions = menus.map(menu =>
          this.accountPermissionRepository.create({
            accountId: account.id,
            menuId: menu.id,
            permissionId: readPermission.id,
            status: false,
            createdBy: dto.createdBy,
          })
        );
        await this.accountPermissionRepository.save(permissions);
      }
    }

    const cacheKeys = await this.cacheService.getKeys('menu_permissions*');
    await Promise.all(cacheKeys.map(key => this.cacheService.del(key)));

    this.clearAccountCache(account.id).catch(err => console.error('Cache clear failed:', err));

    const designation = await this.designationRepository.findOne({ where: { id: dto.designationId } });

    console.log('=== SENDING WELCOME EMAIL ===');
    console.log('Template:', EmailTemplateType.STAFF_WELCOME);
    console.log('To:', account.email);
    
    // Send welcome email with credentials
    this.emailService.sendTemplateEmail(EmailTemplateType.STAFF_WELCOME, account.email, {
      staffName: `${dto.firstName} ${dto.lastName}`,
      userId: account.userId,
      email: account.email,
      password: generatedPassword,
      designation: designation?.name || 'Staff',
      loginUrl:'https://admin.example.com'
    }).then(success => {
      console.log('Email send result:', success ? 'SUCCESS' : 'FAILED');
    }).catch(err => {
      console.error('Email send error:', err);
    });

    console.log('=== STAFF CREATION COMPLETED ===');

    return {
      accountId: account.id,
      userId: account.userId,
      email: account.email,
      loginId: account.loginId,
      designation: designation ? {
        id: designation.id,
        name: designation.name,
        description: designation.description,
      } : null,
    };
  }

  async createUser(dto: CreateUserDto) {
    // Check if phone number already exists for any role
    const existing = await this.accountRepository.findOne({
      where: [
        { phoneNumber: dto.phone },
        { email: dto.email },
      ],
    });

    if (existing) {
      if (existing.phoneNumber === dto.phone) {
        throw new CustomException(
          { code: 'PHONE_EXISTS', message: 'Phone number already registered' },
          MessageType.ERROR,
          HttpStatus.CONFLICT
        );
      }
      throw new CustomException(MESSAGE_CODES.USER_ALREADY_EXISTS, MessageType.ERROR, HttpStatus.CONFLICT);
    }

    const userId = await this.userIdGeneratorService.generateUserId(UserRoles.USER);
    
    // Validate generated userId
    if (!userId || userId.includes('NaN') || userId.includes('undefined')) {
      console.error('Invalid userId generated for user:', userId);
      throw new CustomException(
        { code: 'USER_ID_GENERATION_FAILED', message: 'Failed to generate valid user ID' },
        MessageType.ERROR,
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
    
    const password = await bcrypt.hash(dto.password, 10);

    const account = await this.accountRepository.save(
      this.accountRepository.create({
        loginId: dto.phone, // Use phone as loginId
        userId,
        email: dto.email,
        phoneNumber: dto.phone,
        password,
        roles: UserRoles.USER,
        status: UserStatus.ACTIVE,
        createdBy: dto.createdBy,
      }),
    );

    const userDetail = this.userDetailRepository.create({} as any);
    Object.assign(userDetail, {
      accountId: account.id,
      firstName: dto.firstName,
      middleName: dto.middleName,
      lastName: dto.lastName,
      ...(dto.dateOfBirth && { dateOfBirth: new Date(dto.dateOfBirth) }),
      gender: dto.gender,
      profilePicture: dto.profilePicture,
      bio: dto.bio,
      address: dto.address,
      cityId: dto.cityId,
      createdBy: dto.createdBy,
    });
    await this.userDetailRepository.save(userDetail);

    this.clearAccountCache(account.id).catch(err => console.error('Cache clear failed:', err));

    return {
      accountId: account.id,
      userId: account.userId,
      email: account.email,
      loginId: account.loginId,
    };
  }

  async createDriver(dto: CreateDriverDto) {
    // Check if phone number already exists for any role
    const existing = await this.accountRepository.findOne({
      where: [
        { phoneNumber: dto.phone },
        ...(dto.email ? [{ email: dto.email }] : []),
      ],
    });

    if (existing) {
      if (existing.phoneNumber === dto.phone) {
        throw new CustomException(
          { code: 'PHONE_EXISTS', message: 'Phone number already registered' },
          MessageType.ERROR,
          HttpStatus.CONFLICT
        );
      }
      throw new CustomException(
        { code: 'EMAIL_EXISTS', message: 'Email already registered' },
        MessageType.ERROR,
        HttpStatus.CONFLICT
      );
    }

    const userId = await this.userIdGeneratorService.generateUserId(UserRoles.DRIVER);
    
    // Validate generated userId
    if (!userId || userId.includes('NaN') || userId.includes('undefined')) {
      console.error('Invalid userId generated for driver:', userId);
      throw new CustomException(
        { code: 'USER_ID_GENERATION_FAILED', message: 'Failed to generate valid user ID' },
        MessageType.ERROR,
        HttpStatus.INTERNAL_SERVER_ERROR
      );
    }
    
    console.log('Creating driver with userId:', userId);
    const password = await bcrypt.hash(dto.password, 10);

    const account = await this.accountRepository.save(
      this.accountRepository.create({
        loginId: dto.phone, // Use phone as loginId
        userId,
        email: dto.email,
        phoneNumber: dto.phone,
        password,
        roles: UserRoles.DRIVER,
        status: UserStatus.ACTIVE,
        createdBy: dto.createdBy,
      }),
    );

    const driver = await this.driverRepository.save(
      this.driverRepository.create({
        accountId: account.id,
        name: dto.name,
        address: dto.address,
        pincodeId: dto.pincodeId,
        selfieUrl: dto.profilePicture,
        dateOfBirth: dto.dateOfBirth,
        stateId: dto.stateId,
        cityId: dto.cityId,
        activeStatus: dto.activeStatus,
        termsAccepted: dto.termsAccepted ?? false,
        totalRides: 0,
        rating: 0,
        isVerified: false,
        createdBy: dto.createdBy,
      }),
    );

    const global = await this.globalParameterRepository.findOne({
      where: { status: DefaultStatus.ACTIVE },
    });

    const autoApprove = !(global?.requireBackgroundCheck ?? true);

    const application = new ApplicationMonitoring();
    application.driverId = driver.id;
    application.accountId = account.id;
    application.status = autoApprove ? ApplicationStatus.APPROVED : ApplicationStatus.PENDING;
    if (autoApprove) {
      application.reviewedBy = dto.createdBy || 'SYSTEM_AUTO_APPROVAL';
      application.reviewedAt = new Date();
    }
    
    await this.applicationRepository.save(application);

    if (autoApprove) {
      await this.walletRepository.save(
        this.walletRepository.create({
          accountId: account.id,
          balance: 0,
          totalRecharged: 0,
          totalDeducted: 0,
          status: DefaultStatus.ACTIVE,
          createdBy: dto.createdBy,
        }),
      );
      
      account.status = UserStatus.ACTIVE;
      driver.isVerified = true;
      await this.accountRepository.save(account);
      await this.driverRepository.save(driver);
    }
    this.clearAccountCache(account.id).catch(err => console.error('Cache clear failed:', err));

    return {
      accountId: account.id,
      userId: account.userId,
      email: account.email,
      loginId: account.loginId,
    };
  }

  async findAll(query: AccountQueryDto): Promise<{ result: any[]; count: number }> {
    const cacheKey = `accounts:${JSON.stringify(query)}`;
    const cached = await this.cacheService.get<{ result: any[]; count: number }>(cacheKey);
    if (cached) return cached;

    const { offset = 0, limit = 10 } = query;
    const qb = this.queryBuilderService.buildQuery(
      this.accountRepository,
      query,
      this.queryConfig,
    );

    const paginated = await this.queryBuilderService.paginate(qb, offset, limit);
    const result = { result: paginated.data, count: paginated.total };
    this.cacheService.set(cacheKey, result, 300).catch(err => console.error('Cache set failed:', err));
    return result;
  }

  async findById(id: string): Promise<any> {
    const cacheKey = `account:${id}`;
    const cached = await this.cacheService.get<any>(cacheKey);
    if (cached) return cached;

    const account = await this.accountRepository.findOne({
      where: { id },
      relations: ['userDetail', 'driver'],
    });

    if (!account) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    await this.cacheService.set(cacheKey, account, 300);
    return account;
  }

  async findUserProfile(id: string): Promise<any> {
    const account = await this.accountRepository.findOne({
      where: { id, roles: UserRoles.USER },
      relations: ['userDetail'],
    });
    if (!account) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    const rideStats = await this.accountRepository.manager
      .createQueryBuilder()
      .select('COUNT(*)', 'totalRides')
      .addSelect('COALESCE(SUM(COALESCE(r.hours, 0) + COALESCE(r.days, 0) * 12), 0)', 'totalHours')
      .from('rides', 'r')
      .where('r.userAccountId = :id', { id })
      .andWhere('r.status = :status', { status: RideStatus.COMPLETED })
      .getRawOne();

    return {
      ...account,
      userDetail: {
        ...account.userDetail,
        totalRides: Number(rideStats?.totalRides || 0),
        totalHours: Number(rideStats?.totalHours || 0),
        rating: Number(account.userDetail?.rating || 0)
      }
    };
  }

  async findDriverProfile(id: string): Promise<any> {
    const account = await this.accountRepository
      .createQueryBuilder('account')
      .leftJoinAndSelect('account.driver', 'driver')
      .leftJoinAndSelect('driver.state', 'state')
      .leftJoinAndSelect('driver.city', 'city')
      .leftJoinAndSelect('driver.pincode', 'pincode')
      .leftJoinAndSelect('driver.license', 'license')
      .leftJoinAndSelect('license.stateOfAuthority', 'stateOfAuthority')
      .leftJoinAndSelect('license.vehicleType', 'licenseVehicleType')
      .leftJoinAndSelect('license.transmissionType', 'licenseTransmissionType')
      .leftJoinAndSelect('driver.documents', 'documents')
      .leftJoinAndSelect('driver.driverServices', 'driverServices')
      .leftJoinAndSelect('driverServices.serviceType', 'serviceType')
      .leftJoinAndSelect('driverServices.transmissionType', 'transmissionType')
      .leftJoinAndSelect('driverServices.vehicleType', 'vehicleType')
      .leftJoinAndSelect('account.wallet', 'wallet')
      .where('account.id = :id', { id })
      .andWhere('account.roles = :roles', { roles: UserRoles.DRIVER })
      .getOne();

    if (!account) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    if (account.driver) {
      const rideStats = await this.accountRepository.manager
        .createQueryBuilder()
        .select('COUNT(*)', 'totalRides')
        .addSelect('COALESCE(SUM(COALESCE(r.hours, 0) + COALESCE(r.days, 0) * 12), 0)', 'totalHours')
        .from('rides', 'r')
        .where('r.driverAccountId = :id', { id })
        .andWhere('r.status = :status', { status: RideStatus.COMPLETED })
        .getRawOne();

      const application = await this.applicationRepository.findOne({
        where: { driverId: account.driver.id },
        order: { createdAt: 'DESC' }
      });

      const driverLocation = await this.driverLocationRepository.findOne({
        where: { accountId: id, isActive: true },
        order: { lastUpdated: 'DESC' }
      });

      const allDocumentTypes = ['DRIVING_LICENSE', 'ADHAAR', 'PAN'];
      const uploadedDocs = account.driver.documents || [];
      
      (account.driver as any).documents = allDocumentTypes.map(docType => {
        const uploaded = uploadedDocs.find(d => d.documentType === docType);
        return uploaded ? { 
          ...uploaded, 
          isUploaded: true 
        } : { 
          documentType: docType, 
          isUploaded: false,
          frontImageUrl: null,
          backImageUrl: null
        };
      });
      (account.driver as any).application = application;
      (account.driver as any).location = driverLocation ? {
        latitude: driverLocation.latitude,
        longitude: driverLocation.longitude,
        address: driverLocation.address,
        city: driverLocation.city,
        state: driverLocation.state,
        accuracy: driverLocation.accuracy,
        lastUpdated: driverLocation.lastUpdated
      } : null;
      (account.driver as any).totalRides = Number(rideStats?.totalRides || 0);
      (account.driver as any).totalHours = Number(rideStats?.totalHours || 0);
      (account.driver as any).rating = Number(account.driver.rating || 0);
    }

    return account;
  }

  async findAdminProfile(id: string): Promise<any> {
    const account = await this.accountRepository.findOne({
      where: [{ id, roles: UserRoles.ADMIN }, { id, roles: UserRoles.STAFF }],
      relations: ['staffDetail', 'staffDetail.designation'],
    });
    if (!account) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    // Get account permissions for both admin and staff
    const permissions = await this.accountPermissionRepository.find({
      where: { accountId: id },
      relations: ['menu', 'permission'],
    });
    (account as any).permissions = permissions;

    return account;
  }

  async findAllUsers(query: AccountQueryDto): Promise<{ result: any[]; count: number }> {
    query.roles = UserRoles.USER;
    return this.findAll(query);
  }

  async findAllDrivers(query: AccountQueryDto): Promise<{ result: any[]; count: number }> {
    query.roles = UserRoles.DRIVER;
    return this.findAll(query);
  }

  async findUserById(id: string): Promise<any> {
    return this.findUserProfile(id);
  }

  async findDriverById(id: string): Promise<any> {
    console.log('=== findDriverById called with ID:', id);
    
    const account = await this.accountRepository
      .createQueryBuilder('account')
      .leftJoinAndSelect('account.driver', 'driver')
      .leftJoinAndSelect('driver.state', 'state')
      .leftJoinAndSelect('driver.city', 'city')
      .leftJoinAndSelect('driver.pincode', 'pincode')
      .leftJoinAndSelect('driver.license', 'license')
      .leftJoinAndSelect('license.stateOfAuthority', 'stateOfAuthority')
      .leftJoinAndSelect('license.vehicleType', 'licenseVehicleType')
      .leftJoinAndSelect('license.transmissionType', 'licenseTransmissionType')
      .leftJoinAndSelect('driver.documents', 'documents')
      .leftJoinAndSelect('driver.driverServices', 'driverServices')
      .leftJoinAndSelect('driverServices.serviceType', 'serviceType')
      .leftJoinAndSelect('driverServices.transmissionType', 'transmissionType')
      .leftJoinAndSelect('driverServices.vehicleType', 'vehicleType')
      .leftJoinAndSelect('account.wallet', 'wallet')
      .where('account.id = :id', { id })
      .andWhere('account.roles = :roles', { roles: UserRoles.DRIVER })
      .getOne();

    if (!account) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    if (account.driver) {
      const rideStats = await this.accountRepository.manager
        .createQueryBuilder()
        .select('COUNT(*)', 'totalRides')
        .addSelect('COALESCE(SUM(COALESCE(r.hours, 0) + COALESCE(r.days, 0) * 12), 0)', 'totalHours')
        .from('rides', 'r')
        .where('r.driverAccountId = :id', { id })
        .andWhere('r.status = :status', { status: RideStatus.COMPLETED })
        .getRawOne();

      const application = await this.applicationRepository.findOne({
        where: { driverId: account.driver.id },
        order: { createdAt: 'DESC' }
      });

      // Get approver details if application was approved
      let approvedBy: any = null;
      if (application?.reviewedBy && application.status === ApplicationStatus.APPROVED) {
        const approver = await this.accountRepository.findOne({
          where: { id: application.reviewedBy },
          relations: ['staffDetail'],
          select: ['id', 'userId', 'email', 'roles']
        });
        if (approver) {
          approvedBy = {
            id: approver.id,
            userId: approver.userId,
            email: approver.email,
            roles: approver.roles,
            name: approver.staffDetail ? `${approver.staffDetail.firstName} ${approver.staffDetail.lastName}`.trim() : 'Admin',
            approvedAt: application.reviewedAt
          };
        }
      }

      const driverLocation = await this.driverLocationRepository.findOne({
        where: { accountId: id, isActive: true },
        order: { lastUpdated: 'DESC' }
      });

      const allDocumentTypes = ['DRIVING_LICENSE', 'ADHAAR', 'PAN'];
      const uploadedDocs = account.driver.documents || [];
      
      (account.driver as any).documents = allDocumentTypes.map(docType => {
        const uploaded = uploadedDocs.find(d => d.documentType === docType);
        return uploaded ? { 
          ...uploaded, 
          isUploaded: true 
        } : { 
          documentType: docType, 
          isUploaded: false,
          frontImageUrl: null,
          backImageUrl: null
        };
      });

      // Add pricing details to driver services
      if (account.driver.driverServices) {
        (account.driver as any).driverServices = account.driver.driverServices.map(ds => ({
          ...ds,
          pricing: {
            serviceTypeFare: Number(ds.serviceType?.baseFare || 0),
            vehicleTypeFare: Number(ds.vehicleType?.fare || 0),
            transmissionTypeFare: Number(ds.transmissionType?.fare || 0),
            totalBaseFare: Number(ds.serviceType?.baseFare || 0) + Number(ds.vehicleType?.fare || 0) + Number(ds.transmissionType?.fare || 0)
          }
        }));
      }

      (account.driver as any).application = application;
      (account.driver as any).approvedBy = approvedBy;
      (account.driver as any).location = driverLocation ? {
        latitude: driverLocation.latitude,
        longitude: driverLocation.longitude,
        address: driverLocation.address,
        city: driverLocation.city,
        state: driverLocation.state,
        accuracy: driverLocation.accuracy,
        lastUpdated: driverLocation.lastUpdated
      } : null;
      (account.driver as any).totalRides = Number(rideStats?.totalRides || 0);
      (account.driver as any).totalHours = Number(rideStats?.totalHours || 0);
      (account.driver as any).rating = Number(account.driver.rating || 0);
    }

    return account;
  }



  async updateByUser(id: string, dto: UpdateAccountByUserDto) {
    const account = await this.accountRepository.findOne({ where: { id } });
    if (!account) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    Object.assign(account, dto);
    await this.accountRepository.save(account);
    this.clearAccountCache(id).catch(err => console.error('Cache clear failed:', err));
  }

  async updateUserStatus(id: string, status: UserStatus, updatedBy: string) {
    const account = await this.accountRepository.findOne({ where: { id, roles: UserRoles.USER } });
    if (!account) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }
    account.status = status;
    account.updatedBy = updatedBy;
    await this.accountRepository.save(account);
    this.clearAccountCache(id).catch(err => console.error('Cache clear failed:', err));
  }

  async updateDriverStatus(id: string, status: UserStatus, updatedBy: string) {
    const account = await this.accountRepository.findOne({ where: { id, roles: UserRoles.DRIVER } });
    if (!account) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }
    account.status = status;
    account.updatedBy = updatedBy;
    await this.accountRepository.save(account);
    this.clearAccountCache(id).catch(err => console.error('Cache clear failed:', err));
  }

  async updateDriverVerification(id: string, isVerified: boolean, updatedBy: string) {
    const driver = await this.driverRepository.findOne({
      where: [{ id }, { accountId: id }],
      relations: ['account'],
    });

    if (!driver) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    if (driver.account.status !== UserStatus.ACTIVE) {
      throw new CustomException(MESSAGE_CODES.BAD_REQUEST, MessageType.ERROR, HttpStatus.BAD_REQUEST);
    }

    driver.isVerified = isVerified;
    driver.updatedBy = updatedBy;
    await this.driverRepository.save(driver);
    this.clearAccountCache(driver.accountId).catch(err => console.error('Cache clear failed:', err));
  }

  async updateDriverActiveStatus(activeStatus: DriverActiveStatus, updatedBy: string) {
    const driver = await this.driverRepository.findOne({ 
      where: { accountId: updatedBy },
      relations: ['account']
    });
    if (!driver) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    const previousStatus = driver.activeStatus;
    driver.activeStatus = activeStatus;
    driver.updatedBy = updatedBy;
    await this.driverRepository.save(driver);

    const location = await this.driverLocationRepository.findOne({
      where: { accountId: updatedBy, isActive: true },
      order: { lastUpdated: 'DESC' }
    });

    this.liveDashboardService.notifyDriverStatusChange({
      driverId: driver.id,
      accountId: driver.accountId,
      name: driver.name,
      activeStatus: activeStatus,
      previousStatus: previousStatus,
      timestamp: new Date(),
      location: location ? {
        latitude: location.latitude,
        longitude: location.longitude,
        address: location.address,
        city: location.city,
        state: location.state,
        accuracy: location.accuracy,
        lastUpdated: location.lastUpdated
      } : null
    });
    await this.notificationsService.create({
      title: 'Status Updated',
      message: `Your status has been changed to ${activeStatus}`,
      type: NotificationType.IN_APP,
      category: NotificationCategory.SYSTEM,
      priority: NotificationPriority.HIGH,
      userIds: [updatedBy],
      createdBy: updatedBy
    });

    this.clearAccountCache(driver.accountId).catch(err => console.error('Cache clear failed:', err));
  }

  async updateUserSegment(id: string, userSegment: UserSegmentType, updatedBy: string) {
    const account = await this.accountRepository.findOne({ where: { id } });
    if (!account) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }
    account.userSegment = userSegment;
    account.updatedBy = updatedBy;
    await this.accountRepository.save(account);
    this.clearAccountCache(id).catch(err => console.error('Cache clear failed:', err));
  }

  async updateUserDetails(id: string, updateData: any, updatedBy: string) {
    const userDetail = await this.userDetailRepository.findOne({ where: { accountId: id } });
    if (!userDetail) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    if (updateData.email) {
      const account = await this.accountRepository.findOne({ where: { id } });
      if (account && updateData.email !== account.email) {
        const existingEmail = await this.accountRepository.findOne({ where: { email: updateData.email } });
        if (existingEmail) {
          throw new CustomException(
            { code: 'EMAIL_EXISTS', message: 'Email already registered' },
            MessageType.ERROR,
            HttpStatus.CONFLICT
          );
        }
        account.email = updateData.email;
        account.updatedBy = updatedBy;
        await this.accountRepository.save(account);
      }
    }

    Object.assign(userDetail, updateData, { updatedBy });
    await this.userDetailRepository.save(userDetail);

    // Send notifications: FCM (no DB) + Database (with DB)
    await this.sendProfileUpdateNotifications(id, 'user', 'Your profile details have been updated successfully', updatedBy);

    this.clearAccountCache(id).catch(err => console.error('Cache clear failed:', err));
  }

  async updateUserLocation(id: string, latitude: number, longitude: number) {
    const userDetail = await this.userDetailRepository.findOne({ where: { accountId: id } });
    if (!userDetail) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }
    userDetail.latitude = latitude;
    userDetail.longitude = longitude;
    userDetail.lastLocationUpdate = new Date();
    await this.userDetailRepository.save(userDetail);
    this.clearAccountCache(id).catch(err => console.error('Cache clear failed:', err));
  }

  async updateDriverDetails(id: string, updateData: UpdateDriverDetailsDto, updatedBy: string) {
    const driver = await this.driverRepository.findOne({ 
      where: { accountId: id },
      relations: ['license', 'documents']
    });
    const account = await this.accountRepository.findOne({ where: { id } });
    
    if (!driver || !account) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    // Update account fields
    if (updateData.email && updateData.email !== account.email) {
      const existingEmail = await this.accountRepository.findOne({ where: { email: updateData.email } });
      if (existingEmail && existingEmail.id !== id) {
        throw new CustomException(
          { code: 'EMAIL_EXISTS', message: 'Email already registered' },
          MessageType.ERROR,
          HttpStatus.CONFLICT
        );
      }
      account.email = updateData.email;
    }
    if (updateData.phoneNumber && updateData.phoneNumber !== account.phoneNumber) {
      const existingPhone = await this.accountRepository.findOne({ where: { phoneNumber: updateData.phoneNumber } });
      if (existingPhone && existingPhone.id !== id) {
        throw new CustomException(
          { code: 'PHONE_EXISTS', message: 'Phone number already registered' },
          MessageType.ERROR,
          HttpStatus.CONFLICT
        );
      }
      account.phoneNumber = updateData.phoneNumber;
    }

    // Update driver fields
    if (updateData.name) driver.name = updateData.name;
    if (updateData.address) driver.address = updateData.address;
    if (updateData.selfieUrl) driver.selfieUrl = updateData.selfieUrl;
    if (updateData.dateOfBirth) driver.dateOfBirth = new Date(updateData.dateOfBirth);
    if (updateData.gender) driver.gender = updateData.gender;
    if (updateData.authorizationCategory) driver.authorizationCategory = updateData.authorizationCategory;
    if (updateData.stateId) driver.stateId = updateData.stateId;
    if (updateData.cityId) driver.cityId = updateData.cityId;
    if (updateData.pincodeId) driver.pincodeId = updateData.pincodeId;
    if (updateData.currentZoneId) driver.currentZoneId = updateData.currentZoneId;

    driver.updatedBy = updatedBy;
    account.updatedBy = updatedBy;

    await this.driverRepository.save(driver);
    await this.accountRepository.save(account);

    // Update driver license
    if (updateData.drivingLicNo || updateData.yearOfReg || updateData.licenseStateId || 
        updateData.licenseTransmissionTypeId || updateData.licenseVehicleTypeId) {
      
      const DriverLicense = this.driverRepository.manager.getRepository('DriverLicense');
      let license = driver.license;

      if (!license) {
        if (updateData.drivingLicNo && updateData.yearOfReg && updateData.licenseStateId && 
            updateData.licenseTransmissionTypeId && updateData.licenseVehicleTypeId) {
          await DriverLicense.save({
            driverId: driver.id,
            drivingLicNo: updateData.drivingLicNo,
            yearOfReg: updateData.yearOfReg,
            stateOfAuthorityId: updateData.licenseStateId,
            transmissionTypeId: updateData.licenseTransmissionTypeId,
            vehicleTypeId: updateData.licenseVehicleTypeId,
            createdBy: updatedBy,
          });
        }
      } else {
        if (updateData.drivingLicNo) license.drivingLicNo = updateData.drivingLicNo;
        if (updateData.yearOfReg) license.yearOfReg = updateData.yearOfReg;
        if (updateData.licenseStateId) license.stateOfAuthorityId = updateData.licenseStateId;
        if (updateData.licenseTransmissionTypeId) license.transmissionTypeId = updateData.licenseTransmissionTypeId;
        if (updateData.licenseVehicleTypeId) license.vehicleTypeId = updateData.licenseVehicleTypeId;
        license.updatedBy = updatedBy;
        await DriverLicense.save(license);
      }
    }

    // Update driver services (support both formats)
    const hasServiceArrays = updateData.serviceTypeIds && updateData.transmissionTypeIds && updateData.vehicleTypeIds;
    const hasServiceObjects = updateData.driverServices && updateData.driverServices.length > 0;

    if (hasServiceArrays || hasServiceObjects) {
      await this.driverServiceRepository.delete({ driverId: driver.id });

      const services: any[] = [];
      
      if (hasServiceObjects && updateData.driverServices) {
        for (const service of updateData.driverServices) {
          services.push(this.driverServiceRepository.create({
            driverId: driver.id,
            serviceTypeId: service.serviceTypeId,
            transmissionTypeId: service.transmissionTypeId,
            vehicleTypeId: service.vehicleTypeId,
            createdBy: updatedBy,
          }));
        }
      } else if (updateData.serviceTypeIds && updateData.transmissionTypeIds && updateData.vehicleTypeIds) {
        for (const serviceTypeId of updateData.serviceTypeIds) {
          for (const transmissionTypeId of updateData.transmissionTypeIds) {
            for (const vehicleTypeId of updateData.vehicleTypeIds) {
              services.push(this.driverServiceRepository.create({
                driverId: driver.id,
                serviceTypeId,
                transmissionTypeId,
                vehicleTypeId,
                createdBy: updatedBy,
              }));
            }
          }
        }
      }
      
      if (services.length > 0) {
        await this.driverServiceRepository.save(services);
      }
    }

    // Update driver documents
    if (updateData.documents && updateData.documents.length > 0) {
      const DriverDocument = this.driverRepository.manager.getRepository('DriverDocument');
      
      for (const docData of updateData.documents) {
        const existingDoc = driver.documents?.find(d => d.documentType === docData.documentType);
        
        if (existingDoc) {
          if (docData.frontImageUrl) existingDoc.frontImageUrl = docData.frontImageUrl;
          if (docData.backImageUrl) existingDoc.backImageUrl = docData.backImageUrl;
          if (docData.verificationStatus) {
            existingDoc.verificationStatus = docData.verificationStatus;
            if (docData.verificationStatus !== 'PENDING') {
              existingDoc.verifiedBy = updatedBy;
              existingDoc.verifiedAt = new Date();
            }
          }
          if (docData.rejectionReason) existingDoc.rejectionReason = docData.rejectionReason;
          existingDoc.updatedBy = updatedBy;
          await DriverDocument.save(existingDoc);
        } else if (docData.documentType && docData.frontImageUrl && docData.backImageUrl) {
          await DriverDocument.save({
            driverId: driver.id,
            documentType: docData.documentType,
            frontImageUrl: docData.frontImageUrl,
            backImageUrl: docData.backImageUrl,
            verificationStatus: docData.verificationStatus || 'PENDING',
            rejectionReason: docData.rejectionReason,
            createdBy: updatedBy,
          });
        }
      }
    }

    this.clearAccountCache(id).catch(err => console.error('Cache clear failed:', err));
  }

  async updateDriverServices(id: string, serviceTypeIds: string[], transmissionTypeIds: string[], vehicleTypeIds: string[], updatedBy: string) {
    const driver = await this.driverRepository.findOne({ where: { accountId: id } });
    
    if (!driver) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    await this.driverServiceRepository.delete({ driverId: driver.id });

    const services: DriverService[] = [];
    for (const serviceTypeId of serviceTypeIds) {
      for (const transmissionTypeId of transmissionTypeIds) {
        for (const vehicleTypeId of vehicleTypeIds) {
          services.push(this.driverServiceRepository.create({
            driverId: driver.id,
            serviceTypeId,
            transmissionTypeId,
            vehicleTypeId,
            createdBy: updatedBy,
          }));
        }
      }
    }
    await this.driverServiceRepository.save(services);
    this.clearAccountCache(id).catch(err => console.error('Cache clear failed:', err));
  }

  async updateDriverProfile(id: string, updateData: UpdateDriverProfileDto, updatedBy: string) {
    const driver = await this.driverRepository.findOne({ where: { accountId: id } });
    const account = await this.accountRepository.findOne({ where: { id } });
    
    if (!driver || !account) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    if (updateData.email && updateData.email !== account.email) {
      const existingEmail = await this.accountRepository.findOne({ where: { email: updateData.email } });
      if (existingEmail) {
        throw new CustomException(
          { code: 'EMAIL_EXISTS', message: 'Email already registered' },
          MessageType.ERROR,
          HttpStatus.CONFLICT
        );
      }
      account.email = updateData.email;
    }
    if (updateData.name) driver.name = updateData.name;
    if (updateData.address) driver.address = updateData.address;
    if (updateData.selfieUrl) driver.selfieUrl = updateData.selfieUrl;
    if (updateData.dateOfBirth) driver.dateOfBirth = new Date(updateData.dateOfBirth);
    if (updateData.gender) driver.gender = updateData.gender;
    if (updateData.stateId) driver.stateId = updateData.stateId;
    if (updateData.cityId) driver.cityId = updateData.cityId;
    if (updateData.pincodeId) driver.pincodeId = updateData.pincodeId;

    driver.updatedBy = updatedBy;
    account.updatedBy = updatedBy;

    await this.driverRepository.save(driver);
    await this.accountRepository.save(account);

    // Send notifications: FCM (no DB) + Database (with DB)
    await this.sendProfileUpdateNotifications(id, 'driver', 'Your profile has been updated successfully', updatedBy);

    this.clearAccountCache(id).catch(err => console.error('Cache clear failed:', err));
  }

  async deleteAccount(id: string, dto: { reason: string; notes?: string }, updatedBy: string) {
    const account = await this.accountRepository.findOne({ 
      where: { id },
      relations: ['userDetail', 'driver']
    });
    if (!account) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }
    
    const name = account.userDetail?.firstName || account.driver?.name || 'User';
    const deletionDate = new Date();
    deletionDate.setDate(deletionDate.getDate() + 30);
    
    account.status = UserStatus.DELETED;
    account.deletionReason = dto.reason;
    account.deletionNotes = dto.notes || null;
    account.deletionRequestedAt = new Date();
    account.updatedBy = updatedBy;
    account.deletedBy = updatedBy;
    await this.accountRepository.save(account);

    if (account.roles === UserRoles.DRIVER && account.driver) {
      const driver = await this.driverRepository.findOne({ where: { accountId: id } });
      if (driver) {
        driver.isVerified = false;
        driver.activeStatus = DriverActiveStatus.OFFLINE;
        driver.updatedBy = updatedBy;
        await this.driverRepository.save(driver);
      }
    }

    // Invalidate all active sessions
    await this.sessionRepository.update(
      { accountId: id, isActive: true },
      { isActive: false }
    );

    if (account.email) {
      this.emailService.sendTemplateEmail(
        EmailTemplateType.ACCOUNT_DELETION_REQUESTED,
        account.email,
        {
          name,
          reason: dto.reason,
          deletionDate: deletionDate.toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' })
        }
      ).catch(err => console.error('Failed to send deletion request email:', err));
    }

    this.clearAccountCache(id).catch(err => console.error('Cache clear failed:', err));
  }

  async suspendUser(id: string, dto: { reason: string; notes?: string }, updatedBy: string) {
    const account = await this.accountRepository.findOne({ 
      where: { id, roles: UserRoles.USER },
      relations: ['userDetail']
    });
    
    if (!account) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    account.status = UserStatus.SUSPENDED;
    account.updatedBy = updatedBy;
    await this.accountRepository.save(account);

    // Invalidate all active sessions
    await this.sessionRepository.update(
      { accountId: id, isActive: true },
      { isActive: false }
    );

    const name = account.userDetail?.firstName || 'User';

    // Send email notification
    if (account.email) {
      this.emailService.sendTemplateEmail(EmailTemplateType.ACCOUNT_SUSPENDED, account.email, {
        name,
        reason: dto.reason,
        notes: dto.notes || 'No additional notes provided',
        supportEmail: 'support@example.com'
      }).catch(err => console.error('Failed to send suspension email:', err));
    }

    // Send FCM notification
    await this.notificationsService.create({
      title: 'Account Suspended',
      message: `Your account has been suspended. Reason: ${dto.reason}`,
      type: NotificationType.PUSH,
      category: NotificationCategory.SYSTEM,
      priority: NotificationPriority.HIGH,
      userIds: [id],
      createdBy: updatedBy
    }).catch(err => console.error('Failed to send FCM notification:', err));

    this.clearAccountCache(id).catch(err => console.error('Cache clear failed:', err));
  }

  async activateUser(id: string, dto: { notes?: string }, updatedBy: string) {
    const account = await this.accountRepository.findOne({ 
      where: { id, roles: UserRoles.USER },
      relations: ['userDetail']
    });
    
    if (!account) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    account.status = UserStatus.ACTIVE;
    account.updatedBy = updatedBy;
    await this.accountRepository.save(account);

    const name = account.userDetail?.firstName || 'User';

    // Send email notification
    if (account.email) {
      this.emailService.sendTemplateEmail(EmailTemplateType.ACCOUNT_ACTIVATED, account.email, {
        name,
        notes: dto.notes || 'Your account has been activated successfully',
        supportEmail: 'support@example.com'
      }).catch(err => console.error('Failed to send activation email:', err));
    }

    // Send FCM notification
    await this.notificationsService.create({
      title: 'Account Activated',
      message: `Congratulations! Your account has been activated. You can now use all features.`,
      type: NotificationType.PUSH,
      category: NotificationCategory.SYSTEM,
      priority: NotificationPriority.HIGH,
      userIds: [id],
      createdBy: updatedBy
    }).catch(err => console.error('Failed to send FCM notification:', err));

    this.clearAccountCache(id).catch(err => console.error('Cache clear failed:', err));
  }

  async suspendDriver(id: string, dto: { reason: string; notes?: string }, updatedBy: string) {
    const account = await this.accountRepository.findOne({ 
      where: { id, roles: UserRoles.DRIVER },
      relations: ['driver']
    });
    
    if (!account) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    const driver = await this.driverRepository.findOne({ where: { accountId: id } });
    if (!driver) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    account.status = UserStatus.SUSPENDED;
    account.updatedBy = updatedBy;
    driver.isVerified = false;
    driver.activeStatus = DriverActiveStatus.OFFLINE;
    driver.updatedBy = updatedBy;

    await this.accountRepository.save(account);
    await this.driverRepository.save(driver);

    // Invalidate all active sessions
    await this.sessionRepository.update(
      { accountId: id, isActive: true },
      { isActive: false }
    );

    // Send email notification
    if (account.email) {
      this.emailService.sendTemplateEmail(EmailTemplateType.ACCOUNT_SUSPENDED, account.email, {
        name: driver.name,
        reason: dto.reason,
        notes: dto.notes || 'No additional notes provided',
        supportEmail: 'support@example.com'
      }).catch(err => console.error('Failed to send suspension email:', err));
    }

    // Send FCM notification
    await this.notificationsService.create({
      title: 'Account Suspended',
      message: `Your driver account has been suspended. Reason: ${dto.reason}`,
      type: NotificationType.PUSH,
      category: NotificationCategory.SYSTEM,
      priority: NotificationPriority.HIGH,
      userIds: [id],
      createdBy: updatedBy
    }).catch(err => console.error('Failed to send FCM notification:', err));

    this.clearAccountCache(id).catch(err => console.error('Cache clear failed:', err));
  }

  async activateDriver(id: string, dto: { notes?: string }, updatedBy: string) {
    const account = await this.accountRepository.findOne({ 
      where: { id, roles: UserRoles.DRIVER },
      relations: ['driver']
    });
    
    if (!account) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    const driver = await this.driverRepository.findOne({ where: { accountId: id } });
    if (!driver) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    account.status = UserStatus.ACTIVE;
    account.updatedBy = updatedBy;
    driver.isVerified = true;
    driver.updatedBy = updatedBy;

    await this.accountRepository.save(account);
    await this.driverRepository.save(driver);

    // Send email notification
    if (account.email) {
      this.emailService.sendTemplateEmail(EmailTemplateType.ACCOUNT_ACTIVATED, account.email, {
        name: driver.name,
        notes: dto.notes || 'Your account has been activated successfully',
        supportEmail: 'support@example.com'
      }).catch(err => console.error('Failed to send activation email:', err));
    }

    // Send FCM notification
    await this.notificationsService.create({
      title: 'Account Activated',
      message: `Congratulations! Your driver account has been activated. You can now start accepting rides.`,
      type: NotificationType.PUSH,
      category: NotificationCategory.SYSTEM,
      priority: NotificationPriority.HIGH,
      userIds: [id],
      createdBy: updatedBy
    }).catch(err => console.error('Failed to send FCM notification:', err));

    this.clearAccountCache(id).catch(err => console.error('Cache clear failed:', err));
  }

  async getDetailedAccountInfo(id: string): Promise<any> {
    const account = await this.accountRepository.findOne({
      where: { id },
      relations: ['userDetail', 'driver'],
    });
    if (!account) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }
    return account;
  }

  async getUsersCount(): Promise<{ totalUsers: number; activeUsers: number; inactiveUsers: number }> {
    const cacheKey = `users:count`;
    const cached = await this.cacheService.get<{ totalUsers: number; activeUsers: number; inactiveUsers: number }>(cacheKey);
    if (cached) return cached;

    const [total, active, inactive] = await Promise.all([
      this.accountRepository.count({ where: { roles: UserRoles.USER } }),
      this.accountRepository.count({ where: { roles: UserRoles.USER, status: UserStatus.ACTIVE } }),
      this.accountRepository.count({ where: { roles: UserRoles.USER, status: UserStatus.PENDING } }),
    ]);

    const result = { totalUsers: total, activeUsers: active, inactiveUsers: inactive };
    this.cacheService.set(cacheKey, result, 300).catch(err => console.error('Cache set failed:', err));
    return result;
  }

  async getDriversCount(): Promise<{ totalDrivers: number; activeDrivers: number; verifiedDrivers: number; offlineDrivers: number; onlineDrivers: number }> {
    const cacheKey = `drivers:count`;
    const cached = await this.cacheService.get<{ totalDrivers: number; activeDrivers: number; verifiedDrivers: number; offlineDrivers: number; onlineDrivers: number }>(cacheKey);
    if (cached) return cached;

    const [total, active, verified, offline, online] = await Promise.all([
      this.accountRepository.count({ where: { roles: UserRoles.DRIVER } }),
      this.accountRepository.count({ where: { roles: UserRoles.DRIVER, status: UserStatus.ACTIVE } }),
      this.driverRepository.count({ where: { isVerified: true } }),
      this.driverRepository.count({ where: { activeStatus: DriverActiveStatus.OFFLINE } }),
      this.driverRepository.count({ where: { activeStatus: DriverActiveStatus.ONLINE } }),
    ]);

    const result = {
      totalDrivers: total,
      activeDrivers: active,
      verifiedDrivers: verified,
      offlineDrivers: offline,
      onlineDrivers: online,
    };

    this.cacheService.set(cacheKey, result, 300).catch(err => console.error('Cache set failed:', err));
    return result;
  }

  async getStaffCount(): Promise<{ totalStaff: number; activeStaff: number; designations: number }> {
    const cacheKey = `staff:count`;
    const cached = await this.cacheService.get<{ totalStaff: number; activeStaff: number; designations: number }>(cacheKey);
    if (cached) return cached;

    const [total, active, designations] = await Promise.all([
      this.accountRepository.count({ where: { roles: UserRoles.STAFF } }),
      this.accountRepository.count({ where: { roles: UserRoles.STAFF, status: UserStatus.ACTIVE } }),
      this.designationRepository.count({ where: { status: DefaultStatus.ACTIVE } }),
    ]);

    const result = { totalStaff: total, activeStaff: active, designations };
    this.cacheService.set(cacheKey, result, 300).catch(err => console.error('Cache set failed:', err));
    return result;
  }

  async createSubadmin(dto: any) {
    const existing = await this.accountRepository.findOne({
      where: [{ phoneNumber: dto.phone }, { email: dto.email }],
    });
    if (existing) {
      throw new CustomException(MESSAGE_CODES.USER_ALREADY_EXISTS, MessageType.ERROR, HttpStatus.CONFLICT);
    }

    const userId = await this.userIdGeneratorService.generateUserId(UserRoles.SUBADMIN);
    const generatedPassword = this.generateRandomPassword();
    const password = await bcrypt.hash(generatedPassword, 10);

    const account = await this.accountRepository.save(
      this.accountRepository.create({
        loginId: dto.email,
        userId,
        email: dto.email,
        phoneNumber: dto.phone,
        password,
        roles: UserRoles.SUBADMIN,
        status: UserStatus.ACTIVE,
        createdBy: dto.createdBy,
      }),
    );

    const staffDetail = await this.staffDetailRepository.save(
      this.staffDetailRepository.create({
        accountId: account.id,
        firstName: dto.firstName,
        middleName: dto.middleName,
        lastName: dto.lastName,
        email: dto.email,
        phone: dto.phone,
        alternatePhone: dto.alternatePhone,
        dateOfBirth: dto.dateOfBirth,
        gender: dto.gender,
        address: dto.address,
        city: dto.city,
        state: dto.state,
        zipCode: dto.zipCode,
        country: dto.country,
        profilePicture: dto.profilePicture,
        employeeId: dto.employeeId,
        joiningDate: dto.joiningDate,
        salary: dto.salary,
        designationId: dto.designationId,
        createdBy: dto.createdBy,
      }),
    );

    const menus = await this.menuRepository.find({ where: { status: DefaultStatus.ACTIVE } });
    const allPermissions = await this.permissionRepository.find();

    if (allPermissions.length > 0 && menus.length > 0) {
      const permissions: AccountPermission[] = [];
      for (const menu of menus) {
        for (const permission of allPermissions) {
          permissions.push(
            this.accountPermissionRepository.create({
              accountId: account.id,
              menuId: menu.id,
              permissionId: permission.id,
              status: true,
              createdBy: dto.createdBy,
            })
          );
        }
      }
      await this.accountPermissionRepository.save(permissions);
    }

    const designation = await this.designationRepository.findOne({ where: { id: dto.designationId } });
    return {
      accountId: account.id,
      userId: staffDetail.id,
      email: account.email,
      loginId: account.loginId,
      designation: designation ? { id: designation.id, name: designation.name, description: designation.description } : undefined,
    };
  }

  async createAdmin(dto: any) {
    const existing = await this.accountRepository.findOne({
      where: [{ phoneNumber: dto.phone }, { email: dto.email }],
    });
    if (existing) {
      throw new CustomException(MESSAGE_CODES.USER_ALREADY_EXISTS, MessageType.ERROR, HttpStatus.CONFLICT);
    }

    const userId = await this.userIdGeneratorService.generateUserId(UserRoles.ADMIN);
    const generatedPassword = this.generateRandomPassword();
    const password = await bcrypt.hash(generatedPassword, 10);

    const account = await this.accountRepository.save(
      this.accountRepository.create({
        loginId: dto.email,
        userId,
        email: dto.email,
        phoneNumber: dto.phone,
        password,
        roles: UserRoles.ADMIN,
        status: UserStatus.ACTIVE,
        createdBy: dto.createdBy,
      }),
    );

    const staffDetail = await this.staffDetailRepository.save(
      this.staffDetailRepository.create({
        accountId: account.id,
        firstName: dto.firstName,
        middleName: dto.middleName,
        lastName: dto.lastName,
        email: dto.email,
        phone: dto.phone,
        alternatePhone: dto.alternatePhone,
        dateOfBirth: dto.dateOfBirth,
        gender: dto.gender,
        address: dto.address,
        city: dto.city,
        state: dto.state,
        zipCode: dto.zipCode,
        country: dto.country,
        profilePicture: dto.profilePicture,
        employeeId: dto.employeeId,
        joiningDate: dto.joiningDate,
        salary: dto.salary,
        designationId: dto.designationId,
        createdBy: dto.createdBy,
      }),
    );

    const menus = await this.menuRepository.find({ where: { status: DefaultStatus.ACTIVE } });
    const allPermissions = await this.permissionRepository.find();

    if (allPermissions.length > 0 && menus.length > 0) {
      const permissions: AccountPermission[] = [];
      for (const menu of menus) {
        for (const permission of allPermissions) {
          permissions.push(
            this.accountPermissionRepository.create({
              accountId: account.id,
              menuId: menu.id,
              permissionId: permission.id,
              status: true,
              createdBy: dto.createdBy,
            })
          );
        }
      }
      await this.accountPermissionRepository.save(permissions);
    }

    const designation = await this.designationRepository.findOne({ where: { id: dto.designationId } });
    return {
      accountId: account.id,
      userId: staffDetail.id,
      email: account.email,
      loginId: account.loginId,
      designation: designation ? { id: designation.id, name: designation.name, description: designation.description } : undefined,
    };
  }

  async getTeamMembers(accountId: string, query: AccountQueryDto): Promise<PaginatedResult<any>> {
    const { limit = 10, offset = 0 } = query;
    
    const account = await this.accountRepository.findOne({ where: { id: accountId }, select: ['roles'] });
    if (!account) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    const userRole = account.roles;
    let roles: UserRoles[] = [];

    if (userRole === UserRoles.ADMIN) {
      roles = [UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF];
    } else if (userRole === UserRoles.SUBADMIN) {
      roles = [UserRoles.SUBADMIN, UserRoles.STAFF];
    } else if (userRole === UserRoles.STAFF) {
      roles = [UserRoles.STAFF];
    }

    console.log('getTeamMembers - userRole:', userRole);
    console.log('getTeamMembers - roles to fetch:', roles);

    if (roles.length === 0) {
      return { data: [], total: 0 };
    }

    const allAccounts = await this.accountRepository
      .createQueryBuilder('account')
      .select(['account.id', 'account.userId', 'account.email', 'account.roles'])
      .where('account.roles IN (:...roles)', { roles })
      .getMany();

    console.log('Found accounts with roles:', allAccounts.length);

    const qb = this.accountRepository
      .createQueryBuilder('account')
      .leftJoinAndSelect('account.staffDetail', 'staffDetail')
      .leftJoinAndSelect('staffDetail.designation', 'designation')
      .where('account.roles IN (:...roles)', { roles });

    if (query.search) {
      qb.andWhere(
        '(account.email LIKE :search OR account.loginId LIKE :search OR staffDetail.firstName LIKE :search OR staffDetail.lastName LIKE :search)',
        { search: `%${query.search}%` }
      );
    }

    if (query.status) {
      qb.andWhere('account.status = :status', { status: query.status });
    }

    const [data, total] = await qb
      .orderBy('account.createdAt', 'DESC')
      .skip(offset)
      .take(limit)
      .getManyAndCount();

    console.log('Final result - total:', total, 'data length:', data.length);

    return { data, total };
  }

  async updateAdminProfile(accountId: string, dto: any, updatedBy: string): Promise<void> {
    const account = await this.accountRepository.findOne({ where: { id: accountId } });
    if (!account) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    const staffDetail = await this.staffDetailRepository.findOne({ where: { accountId } });
    if (staffDetail) {
      const oldData = { ...staffDetail };
      Object.assign(staffDetail, {
        firstName: dto.firstName ?? staffDetail.firstName,
        middleName: dto.middleName ?? staffDetail.middleName,
        lastName: dto.lastName ?? staffDetail.lastName,
        alternatePhone: dto.alternatePhone ?? staffDetail.alternatePhone,
        dateOfBirth: dto.dateOfBirth ?? staffDetail.dateOfBirth,
        gender: dto.gender ?? staffDetail.gender,
        address: dto.address ?? staffDetail.address,
        city: dto.city ?? staffDetail.city,
        state: dto.state ?? staffDetail.state,
        zipCode: dto.zipCode ?? staffDetail.zipCode,
        country: dto.country ?? staffDetail.country,
        profilePicture: dto.profilePicture ?? staffDetail.profilePicture,
        employeeId: dto.employeeId ?? staffDetail.employeeId,
        joiningDate: dto.joiningDate ?? staffDetail.joiningDate,
        salary: dto.salary ?? staffDetail.salary,
        updatedBy,
      });
      await this.staffDetailRepository.save(staffDetail);
      await this.logStaffActivity(accountId, 'PROFILE_UPDATE', 'Staff updated their profile', oldData, staffDetail, updatedBy);
    }
    await this.clearAccountCache(accountId);
  }

  async updateAdminPassword(accountId: string, currentPassword: string, newPassword: string): Promise<void> {
    const account = await this.accountRepository.findOne({ where: { id: accountId }, select: ['id', 'password'] });
    if (!account) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    const isValid = await bcrypt.compare(currentPassword, account.password);
    if (!isValid) {
      throw new CustomException(MESSAGE_CODES.PASSWORD_INVALID, MessageType.ERROR, HttpStatus.BAD_REQUEST);
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await this.accountRepository.update(accountId, { password: hashedPassword });
    await this.logStaffActivity(accountId, 'PASSWORD_CHANGE', 'Staff changed their password', null, null, accountId);
    await this.clearAccountCache(accountId);
  }

  private async logStaffActivity(staffAccountId: string, action: string, description: string, oldData: any, newData: any, performedBy: string): Promise<void> {
    try {
      const performer = await this.accountRepository.findOne({ where: { id: performedBy }, select: ['id', 'email'], relations: ['staffDetail'] });
      const performedByName = performer?.staffDetail ? `${performer.staffDetail.firstName} ${performer.staffDetail.lastName}` : performer?.email || 'System';

      await this.staffAuditLogRepository.save(
        this.staffAuditLogRepository.create({
          staffAccountId,
          action,
          description,
          oldData,
          newData,
          performedBy,
          performedByName,
        })
      );
    } catch (error) {
      console.error('Failed to log staff activity:', error);
    }
  }

  async getStaffAuditLogs(staffAccountId: string, query: any): Promise<PaginatedResult<StaffAuditLog>> {
    const { limit = 50, offset = 0, action, fromDate, toDate } = query;

    const qb = this.staffAuditLogRepository
      .createQueryBuilder('log')
      .where('log.staffAccountId = :staffAccountId', { staffAccountId });

    if (action) {
      qb.andWhere('log.action = :action', { action });
    }

    if (fromDate) {
      qb.andWhere('log.timestamp >= :fromDate', { fromDate: new Date(fromDate) });
    }

    if (toDate) {
      qb.andWhere('log.timestamp <= :toDate', { toDate: new Date(toDate) });
    }

    const [data, total] = await qb
      .orderBy('log.timestamp', 'DESC')
      .skip(offset)
      .take(limit)
      .getManyAndCount();

    return { data, total };
  }

  async logStaffLogin(accountId: string): Promise<void> {
    const account = await this.accountRepository.findOne({ where: { id: accountId }, select: ['roles'] });
    if (account && [UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF].includes(account.roles)) {
      await this.logStaffActivity(accountId, 'LOGIN', 'Staff logged in', null, null, accountId);
    }
  }

  async logStaffLogout(accountId: string): Promise<void> {
    const account = await this.accountRepository.findOne({ where: { id: accountId }, select: ['roles'] });
    if (account && [UserRoles.ADMIN, UserRoles.SUBADMIN, UserRoles.STAFF].includes(account.roles)) {
      await this.logStaffActivity(accountId, 'LOGOUT', 'Staff logged out', null, null, accountId);
    }
  }

  async updateFcmToken(accountId: string, fcmToken: string): Promise<void> {
    await this.accountRepository.update(accountId, { fcmToken });
    this.clearAccountCache(accountId).catch(err => console.error('Cache clear failed:', err));
  }

  async getFcmTokensByUserIds(userIds: string[]): Promise<string[]> {
    const accounts = await this.accountRepository.find({
      where: userIds.map(id => ({ id })),
      select: ['fcmToken'],
    });
    return accounts.map(a => a.fcmToken).filter(t => t);
  }

  async getNearbyDrivers(latitude: number, longitude: number, radius: number = 10, limit: number = 20): Promise<any[]> {
    const drivers = await this.driverLocationRepository
      .createQueryBuilder('dl')
      .select([
        'dl.accountId',
        'dl.latitude',
        'dl.longitude',
        'dl.accuracy',
        'dl.lastUpdated',
        'dl.address',
        'dl.city',
        'dl.state',
        `(6371 * acos(cos(radians(${latitude})) * cos(radians(dl.latitude)) * cos(radians(dl.longitude) - radians(${longitude})) + sin(radians(${latitude})) * sin(radians(dl.latitude)))) AS distance`
      ])
      .where('dl.isActive = :isActive', { isActive: true })
      .andWhere(`(6371 * acos(cos(radians(${latitude})) * cos(radians(dl.latitude)) * cos(radians(dl.longitude) - radians(${longitude})) + sin(radians(${latitude})) * sin(radians(dl.latitude)))) <= :radius`, { radius })
      .orderBy('distance', 'ASC')
      .limit(limit)
      .getRawMany();

    const driverIds = drivers.map(d => d.dl_accountId);
    const driverAccounts = await this.accountRepository.find({
      where: driverIds.map(id => ({ id })),
      relations: ['driver'],
      select: ['id', 'userId', 'phoneNumber']
    });

    return drivers.map(d => {
      const account = driverAccounts.find(a => a.id === d.dl_accountId);
      return {
        accountId: d.dl_accountId,
        userId: account?.userId,
        phoneNumber: account?.phoneNumber,
        name: account?.driver?.name,
        latitude: +d.dl_latitude,
        longitude: +d.dl_longitude,
        distance: +d.distance,
        accuracy: d.dl_accuracy,
        lastUpdated: d.dl_lastUpdated,
        address: d.dl_address,
        city: d.dl_city,
        state: d.dl_state
      };
    });
  }

  async getNearbyUsers(latitude: number, longitude: number, radius: number = 10, limit: number = 20): Promise<any[]> {
    const users = await this.userDetailRepository
      .createQueryBuilder('ud')
      .leftJoin('ud.account', 'account')
      .select([
        'ud.accountId',
        'ud.firstName',
        'ud.lastName',
        'ud.latitude',
        'ud.longitude',
        'ud.lastLocationUpdate',
        'ud.address',
        `(6371 * acos(cos(radians(${latitude})) * cos(radians(ud.latitude)) * cos(radians(ud.longitude) - radians(${longitude})) + sin(radians(${latitude})) * sin(radians(ud.latitude)))) AS distance`
      ])
      .where('ud.latitude IS NOT NULL')
      .andWhere('ud.longitude IS NOT NULL')
      .andWhere(`(6371 * acos(cos(radians(${latitude})) * cos(radians(ud.latitude)) * cos(radians(ud.longitude) - radians(${longitude})) + sin(radians(${latitude})) * sin(radians(ud.latitude)))) <= :radius`, { radius })
      .orderBy('distance', 'ASC')
      .limit(limit)
      .getRawMany();

    const userIds = users.map(u => u.ud_accountId);
    const userAccounts = await this.accountRepository.find({
      where: userIds.map(id => ({ id })),
      select: ['id', 'userId', 'phoneNumber']
    });

    return users.map(u => {
      const account = userAccounts.find(a => a.id === u.ud_accountId);
      return {
        accountId: u.ud_accountId,
        userId: account?.userId,
        phoneNumber: account?.phoneNumber,
        name: `${u.ud_firstName || ''} ${u.ud_lastName || ''}`.trim(),
        latitude: +u.ud_latitude,
        longitude: +u.ud_longitude,
        distance: +u.distance,
        lastLocationUpdate: u.ud_lastLocationUpdate,
        address: u.ud_address
      };
    });
  }

  async hardDeleteUser(id: string, dto: { reason: string; notes?: string }, deletedBy: string) {
    const account = await this.accountRepository.findOne({ 
      where: { id, roles: UserRoles.USER },
      relations: ['userDetail']
    });
    
    if (!account) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    await this.accountRepository.manager.transaction(async (manager) => {
      if (account.userDetail) {
        await manager.delete(UserDetail, { accountId: id });
      }
      await manager.delete(Account, { id });
    });

    if (account.email) {
      this.emailService.sendAccountDeletionEmail(
        account.email, 
        account.userDetail?.firstName || 'User', 
        dto.reason, 
        dto.notes
      ).catch(err => console.error('Failed to send deletion email:', err));
    }

    this.clearAccountCache(id).catch(err => console.error('Cache clear failed:', err));
  }

  async hardDeleteDriver(id: string, dto: { reason: string; notes?: string }, deletedBy: string) {
    const account = await this.accountRepository.findOne({ 
      where: { id, roles: UserRoles.DRIVER },
      relations: ['driver', 'wallet']
    });
    
    if (!account) {
      throw new CustomException(MESSAGE_CODES.NOT_FOUND, MessageType.ERROR, HttpStatus.NOT_FOUND);
    }

    await this.accountRepository.manager.transaction(async (manager) => {
      if (account.driver) {
        // Delete in correct order to respect foreign key constraints
        
        // 1. Delete ride ratings where this account is involved
        const RideRating = manager.getRepository('RideRating');
        await RideRating.delete({ ratedByAccountId: id });
        await RideRating.delete({ ratedToAccountId: id });
        
        // 2. Delete rides where this driver is involved
        const Ride = manager.getRepository('Ride');
        await Ride.delete({ driverAccountId: id });
        
        // 3. Delete payment history records
        const PaymentHistory = manager.getRepository('PaymentHistory');
        await PaymentHistory.delete({ accountId: id });
        await PaymentHistory.delete({ fromAccountId: id });
        await PaymentHistory.delete({ toAccountId: id });
        
        // 4. Delete wallet transactions first (before wallet)
        if (account.wallet) {
          const WalletTransaction = manager.getRepository('WalletTransaction');
          await WalletTransaction.delete({ walletId: account.wallet.id });
          await WalletTransaction.delete({ accountId: id });
        }
        
        // 5. Delete driver services
        await manager.delete(DriverService, { driverId: account.driver.id });
        
        // 6. Delete driver documents
        const DriverDocument = manager.getRepository('DriverDocument');
        await DriverDocument.delete({ driverId: account.driver.id });
        
        // 7. Delete driver licenses
        const DriverLicense = manager.getRepository('DriverLicense');
        await DriverLicense.delete({ driverId: account.driver.id });
        
        // 8. Delete driver locations
        await manager.delete(DriverLocation, { accountId: id });
        
        // 9. Delete application monitoring
        await manager.delete(ApplicationMonitoring, { driverId: account.driver.id });
        
        // 10. Delete driver record
        await manager.delete(Driver, { id: account.driver.id });
      }
      
      // 11. Delete wallet (after wallet transactions)
      await manager.delete(Wallet, { accountId: id });
      
      // 12. Delete account permissions
      await manager.delete(AccountPermission, { accountId: id });
      
      // 13. Delete sessions
      const Session = manager.getRepository('Session');
      await Session.delete({ accountId: id });
      
      // 14. Finally delete account
      await manager.delete(Account, { id });
    });

    if (account.email) {
      this.emailService.sendAccountDeletionEmail(
        account.email, 
        account.driver?.name || 'Driver', 
        dto.reason, 
        dto.notes
      ).catch(err => console.error('Failed to send deletion email:', err));
    }

    this.clearAccountCache(id).catch(err => console.error('Cache clear failed:', err));
  }

  private async clearAccountCache(id: string) {
    const patterns = [
      `account:${id}`,
      `accounts:*`,
      `users:*`,
      `drivers:*`,
      `users:count`,
      `drivers:count`,
    ];
    await Promise.all(patterns.map(p => this.cacheService.del(p)));
  }

  private generateRandomPassword(): string {
    const length = 12;
    const charset = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*';
    let password = '';
    for (let i = 0; i < length; i++) {
      password += charset.charAt(Math.floor(Math.random() * charset.length));
    }
    return password;
  }

  private async loadAccountForIdCard(accountId: string): Promise<any> {
    const account = await this.accountRepository
      .createQueryBuilder('account')
      .leftJoinAndSelect('account.staffDetail', 'staffDetail')
      .leftJoinAndSelect('staffDetail.designation', 'designation')
      .where('account.id = :id', { id: accountId })
      .getOne();
    if (!account) throw new Error('Account not found');
    return account;
  }

  async generateIdCardBothSides(accountId: string): Promise<IdCardBothSidesResult> {
    const account = await this.loadAccountForIdCard(accountId);
    const settings = await this.getIdCardSettings();
    return generateIdCardBothSides(account, settings);
  }

  async generateIdCardCombined(accountId: string): Promise<{ data: Buffer; contentType: string; filename: string }> {
    const account = await this.loadAccountForIdCard(accountId);
    const settings = await this.getIdCardSettings();
    return generateIdCardCombined(account, settings);
  }

  private async getIdCardSettings(): Promise<any> {
    const [s] = await this.settingRepository.find();
    return {
      companyName:    s?.companyName    || 'Hlo Drive',
      companyAddress: s?.companyAddress || '',
      companyPhone:   s?.supportPhone   || '',
      companyEmail:   s?.supportEmail   || '',
      companyWebsite: s?.companyWebsite || '',
      logoUrl:        s?.logoLight      || s?.logoDark || '',
    };
  }

  private async sendProfileUpdateNotifications(accountId: string, userType: 'user' | 'driver', message: string, updatedBy: string): Promise<void> {
    try {
      // Get account details and settings
      const [account, settings] = await Promise.all([
        this.accountRepository.findOne({ 
          where: { id: accountId }, 
          select: ['fcmToken', 'email', 'userId', 'roles'],
          relations: ['driver', 'userDetail']
        }),
        this.settingsService.getSystemSettings()
      ]);

      if (!account) return;

      const companyLogoUrl = settings?.logoLight ?? undefined;
      const userName = account.roles === 'DRIVER' 
        ? account.driver?.name 
        : `${account.userDetail?.firstName || ''} ${account.userDetail?.lastName || ''}`.trim() || account.userId;

      // FCM Notification (no DB storage)
      if (account.fcmToken) {
        try {
          await this.firebaseService.sendNotification(
            [account.fcmToken],
            '✏️ Profile Updated',
            message,
            { 
              type: 'profile_updated', 
              userType,
              accountId 
            },
            companyLogoUrl
          );
        } catch (error) {
          // Silent error handling for FCM
        }
      }

      // Database Notification (important record)
      try {
        await this.notificationsService.create({
          title: 'Profile Updated',
          message,
          type: NotificationType.IN_APP,
          category: NotificationCategory.SYSTEM,
          priority: NotificationPriority.NORMAL,
          userIds: [accountId],
          createdBy: updatedBy
        });
      } catch (error) {
        // Silent error handling for DB notification
      }
    } catch (error) {
      // Silent error handling for entire notification process
    }
  }
}