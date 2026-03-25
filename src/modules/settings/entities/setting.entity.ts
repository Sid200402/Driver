/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import { Column, Entity, OneToMany } from 'typeorm';
import { BaseEntity } from '../../../shared/entity/base.entity';
import { PartnerCommissionType } from '../../../shared/enums/partner-commission-type.enum';
import { DefaultStatus } from '../../../shared/enums/status.enum';


@Entity('settings')
export class Setting extends BaseEntity {
  @Column({ type: 'varchar', length: 100, nullable: false })
  title: string;

  @Column('text')
  message: string;

  @Column('json')
  userSetting: object;

  @Column('json')
  adminSetting: object;

  @Column('json')
  mobileSetting: object;

  @Column()
  userDomain: string;

  @Column()
  adminDomain: string;

  @Column()
  mobileDomain: string;

  @Column({ default: false })
  userMaintenanceMode: boolean;

  @Column({ default: false })
  adminMaintenanceMode: boolean;

  @Column({ default: false })
  mobileMaintenanceMode: boolean;

  @Column({ nullable: true })
  userLoginLogo: string;

  @Column({ nullable: true })
  adminLoginLogo: string;

  @Column({ nullable: true })
  mobileLoginLogo: string;

  @Column({ nullable: true })
  userRegisterLogo: string;

  @Column({ nullable: true })
  adminRegisterLogo: string;

  @Column({ nullable: true })
  mobileRegisterLogo: string;

  @Column({ nullable: true })
  userLoginBackground: string;

  @Column({ nullable: true })
  adminLoginBackground: string;

  @Column({ nullable: true })
  mobileLoginBackground: string;

  @Column({ nullable: true })
  userRegisterBackground: string;

  @Column({ nullable: true })
  adminRegisterBackground: string;

  @Column({ nullable: true })
  mobileRegisterBackground: string;

  @Column({ default: 1 })
  accountLevel: number;

  @Column({ default: false })
  multiDeviceLogin: boolean;

  @Column({ type: 'enum', enum: PartnerCommissionType })
  partnerCommissionType: PartnerCommissionType;

  @Column({ type: 'enum', enum: DefaultStatus, default: DefaultStatus.ACTIVE })
  status: DefaultStatus;

  // Site Information
  @Column({ nullable: true, default: 'Admin Panel' })
  siteTitle: string;

  @Column({ nullable: true, default: 'Ride Management Platform' })
  siteTagline: string;

  @Column({ type: 'text', nullable: true, default: 'Complete admin panel for managing rides, drivers, and users' })
  siteDescription: string;

  @Column({ nullable: true })
  logoLight: string;

  @Column({ nullable: true })
  logoDark: string;

  @Column({ nullable: true })
  favicon: string;

  @Column({ nullable: true, default: 'English' })
  defaultLanguage: string;

  // Contact Information
  @Column({ nullable: true, default: 'support@hellodriver.com' })
  supportEmail: string;

  @Column({ nullable: true, default: '+1 234 567 8900' })
  supportPhone: string;

  @Column({ nullable: true, default: 'HelloDriver Corp' })
  companyName: string;

  @Column({ nullable: true, default: 'https://hellodriver.com' })
  companyWebsite: string;

  @Column({ type: 'text', nullable: true, default: '123 Business St, Suite 100, San Francisco, CA 94105, USA' })
  companyAddress: string;

  // Social Media Links
  @Column({ nullable: true })
  facebookUrl: string;

  @Column({ nullable: true })
  twitterUrl: string;

  @Column({ nullable: true })
  instagramUrl: string;

  @Column({ nullable: true })
  linkedinUrl: string;

}


