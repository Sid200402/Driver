/**
 * Copyright (c) 2025 Webapp Software Solutions. All rights reserved.
 * This file belongs to Webapp Software Solutions and is proprietary and confidential.
 * Unauthorized copying of this file, via any medium is strictly prohibited.
 * Website: https://webappssoft.com
 */

import {
  Body,
  Controller,
  Get,
  Inject,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { Public } from '../../core/decorators/public.decorator';
import { RolesGuard } from '../../core/guards/roles.guard';
import type { IUser } from '../../core/interfaces/user.interface';
import { MESSAGE_CODES } from '../../shared/constants/message-codes';
import { UserRoles } from '../../shared/enums/accouts.enum';
import { MessageType } from '../../shared/enums/message-type.enum';
import { CustomException } from '../../shared/exceptions/custom.exception';
import {
  createSuccessResponse,
  type IApiResponse,
} from '../../shared/utils/response.util';
import {
  LoginWithFacebookDto,
  LoginWithGoogleDto,
  LoginWithOTPDto,
  VerifyOTPDto,
} from './dto/login.dto';
import { AdminLoginStep1Dto, AdminLoginStep2Dto } from './dto/admin-login.dto';
import { ForgotPasswordDto, ResetPasswordDto, VerifyResetOTPDto } from './dto/forgot-password.dto';
import { RegisterDriverDto, RegisterUserDto, SendOtpDto, CompleteRegistrationDto, CompleteDriverRegistrationDto } from './dto/register.dto';
import { CheckEmailDto } from './dto/check-email.dto';
import type {
  AuthResult,
  IAuthenticationService,
  ILogoutService,
  TokenPair,
} from './interfaces/auth.interface';
import { PasswordResetService } from './services/password-reset.service';
import { SessionService } from './services/session.service';
import { TokenService } from './services/token.service';
import { CacheService } from '../../core/services/cache.service';

@ApiTags('auth')
@Controller('auth')
export class AuthController {
  constructor(
    @Inject('IAuthenticationService')
    private readonly auththenticationService: IAuthenticationService,
    @Inject('ILogoutService')
    private readonly logoutService: ILogoutService,
    private readonly passwordResetService: PasswordResetService,
    private readonly sessionService: SessionService,
    private readonly tokenService: TokenService,
    private readonly cacheService: CacheService,
  ) {}

  @Public()
  @Post('admin/login/send-otp')
  @ApiOperation({ summary: '[ADMIN] Send OTP' })
  @ApiBody({ type: AdminLoginStep1Dto })
  @ApiResponse({ status: 200, description: 'OTP sent' })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  async adminSendOtp(
    @Body() loginDto: AdminLoginStep1Dto,
  ): Promise<IApiResponse<{ message: string }>> {
    const result = await this.auththenticationService.adminLoginSendOtp(
      loginDto.loginId,
      loginDto.password,
    );

    return createSuccessResponse(
      MESSAGE_CODES.AUTH_OTP_SENT,
      MessageType.SUCCESS,
      result,
    );
  }

  @Public()
  @Post('admin/login/resend-otp')
  @ApiOperation({ summary: '[ADMIN] Resend OTP' })
  @ApiBody({ type: AdminLoginStep1Dto })
  @ApiResponse({ status: 200, description: 'OTP resent' })
  @ApiResponse({ status: 401, description: 'Invalid credentials' })
  async adminResendOtp(
    @Body() loginDto: AdminLoginStep1Dto,
  ): Promise<IApiResponse<{ message: string }>> {
    const result = await this.auththenticationService.adminLoginSendOtp(
      loginDto.loginId,
      loginDto.password,
    );

    return createSuccessResponse(
      MESSAGE_CODES.AUTH_OTP_SENT,
      MessageType.SUCCESS,
      result,
    );
  }

  @Public()
  @Post('admin/login/verify-otp')
  @ApiOperation({ summary: '[ADMIN] Verify OTP' })
  @ApiBody({ type: AdminLoginStep2Dto })
  @ApiResponse({ status: 200, description: 'Login successful' })
  @ApiResponse({ status: 401, description: 'Invalid OTP' })
  async adminVerifyOtp(
    @Body() loginDto: AdminLoginStep2Dto,
  ): Promise<IApiResponse<AuthResult>> {
    const result = await this.auththenticationService.adminLoginVerifyOtp(
      loginDto.loginId,
      loginDto.otp,
    );

    return createSuccessResponse(
      MESSAGE_CODES.AUTH_LOGIN_SUCCESS,
      MessageType.SUCCESS,
      result,
    );
  }

  @Public()
  @Post('admin/password/send-otp')
  @ApiOperation({ summary: '[ADMIN] Send password reset OTP' })
  @ApiBody({ type: ForgotPasswordDto })
  @ApiResponse({ status: 200, description: 'OTP sent' })
  @ApiResponse({ status: 404, description: 'Email not found' })
  async adminPasswordSendOtp(
    @Body() forgotPasswordDto: ForgotPasswordDto,
  ): Promise<IApiResponse<{ message: string }>> {
    const { otp } = await this.passwordResetService.forgotPassword(forgotPasswordDto.email);

    console.log(`Admin Password Reset OTP for ${forgotPasswordDto.email}: ${otp}`);

    return createSuccessResponse(
      MESSAGE_CODES.AUTH_RESET_OTP_SENT,
      MessageType.SUCCESS,
      { message: 'Verification OTP sent to your email' },
    );
  }

  @Public()
  @Post('admin/password/resend-otp')
  @ApiOperation({ summary: '[ADMIN] Resend password reset OTP' })
  @ApiBody({ type: ForgotPasswordDto })
  @ApiResponse({ status: 200, description: 'OTP resent' })
  @ApiResponse({ status: 404, description: 'Email not found' })
  async adminPasswordResendOtp(
    @Body() forgotPasswordDto: ForgotPasswordDto,
  ): Promise<IApiResponse<{ message: string }>> {
    const { otp } = await this.passwordResetService.forgotPassword(forgotPasswordDto.email);

    console.log(`Admin Password Reset OTP for ${forgotPasswordDto.email}: ${otp}`);

    return createSuccessResponse(
      MESSAGE_CODES.AUTH_RESET_OTP_SENT,
      MessageType.SUCCESS,
      { message: 'Verification OTP resent to your email' },
    );
  }

  @Public()
  @Post('admin/password/verify-otp')
  @ApiOperation({ summary: '[ADMIN] Verify password reset OTP' })
  @ApiBody({ type: VerifyResetOTPDto })
  @ApiResponse({ status: 200, description: 'OTP verified' })
  @ApiResponse({ status: 400, description: 'Invalid OTP' })
  async adminPasswordVerifyOtp(
    @Body() verifyOTPDto: VerifyResetOTPDto,
  ): Promise<IApiResponse<{ verificationToken: string }>> {
    const result = await this.passwordResetService.verifyResetOTP(
      verifyOTPDto.email,
      verifyOTPDto.otp,
    );

    return createSuccessResponse(
      MESSAGE_CODES.AUTH_OTP_VERIFIED,
      MessageType.SUCCESS,
      result,
    );
  }

  @Public()
  @Post('admin/password/reset')
  @ApiOperation({ summary: '[ADMIN] Reset password' })
  @ApiBody({ type: ResetPasswordDto })
  @ApiResponse({ status: 200, description: 'Password reset' })
  @ApiResponse({ status: 400, description: 'Invalid token' })
  async adminPasswordReset(
    @Body() resetPasswordDto: ResetPasswordDto,
  ): Promise<IApiResponse<{ message: string }>> {
    await this.passwordResetService.resetPassword(
      resetPasswordDto.verificationToken,
      resetPasswordDto.newPassword,
      resetPasswordDto.confirmPassword,
    );

    return createSuccessResponse(
      MESSAGE_CODES.AUTH_PASSWORD_RESET_SUCCESS,
      MessageType.SUCCESS,
      { message: 'Admin password reset successful' },
    );
  }

  @Public()
  @Post('check-email')
  @ApiOperation({ 
    summary: 'Check if email already exists', 
    description: 'Validates if an email is already registered. Useful for real-time validation during registration forms.' 
  })
  @ApiBody({ type: CheckEmailDto })
  @ApiResponse({ 
    status: 200, 
    description: 'Email check completed',
    schema: {
      type: 'object',
      properties: {
        success: { type: 'boolean', example: true },
        messageId: { type: 'string', example: 'DATA_004' },
        message: { type: 'string', example: 'Email validation completed' },
        messageType: { type: 'string', example: 'SUCCESS' },
        data: {
          type: 'object',
          properties: {
            exists: { type: 'boolean', example: false },
            role: { type: 'string', example: 'USER', nullable: true },
            message: { type: 'string', example: 'Email is available for registration' }
          }
        }
      }
    }
  })
  @ApiResponse({ status: 400, description: 'Invalid email format' })
  async checkEmail(
    @Body() checkEmailDto: CheckEmailDto,
  ): Promise<IApiResponse<{ exists: boolean; role?: UserRoles; message: string }>> {
    const result = await this.auththenticationService.checkEmailExists(
      checkEmailDto.email,
      checkEmailDto.role,
    );

    return createSuccessResponse(
      MESSAGE_CODES.DATA_RETRIEVED,
      MessageType.SUCCESS,
      result,
    );
  }



  @Public()
  @Post('user/send-otp')
  @ApiOperation({ summary: '[USER] Send OTP - Works for both new and existing users' })
  @ApiBody({ type: SendOtpDto })
  @ApiResponse({ status: 200, description: 'OTP sent' })
  async userSendOtp(
    @Body() dto: SendOtpDto,
  ): Promise<IApiResponse<{ message: string }>> {
    const result = await this.auththenticationService.userSendOtp(dto);
    
    return createSuccessResponse(
      MESSAGE_CODES.AUTH_OTP_SENT,
      MessageType.SUCCESS,
      result,
    );
  }

  @Public()
  @Post('user/verify-otp')
  @ApiOperation({ summary: '[USER] Verify OTP - Returns tokens and latest status' })
  @ApiBody({ type: VerifyOTPDto })
  @ApiResponse({ status: 200, description: 'OTP verified' })
  async userVerifyOtp(
    @Body() dto: VerifyOTPDto,
  ): Promise<IApiResponse<{ message: string; tokens: TokenPair; latest: boolean }>> {
    const result = await this.auththenticationService.userVerifyOtp(dto);
    
    return createSuccessResponse(
      MESSAGE_CODES.AUTH_LOGIN_SUCCESS,
      MessageType.SUCCESS,
      result,
    );
  }

  @Post('user/complete-registration')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth()
  @ApiOperation({ summary: '[USER] Complete registration - Save user details' })
  @ApiBody({ type: CompleteRegistrationDto })
  @ApiResponse({ status: 200, description: 'Registration completed' })
  async userCompleteRegistration(
    @Body() registerDto: CompleteRegistrationDto,
    @CurrentUser() user: IUser,
  ): Promise<IApiResponse<{ message: string }>> {
    const result = await this.auththenticationService.userCompleteRegistration(
      user.id,
      registerDto,
    );
    
    return createSuccessResponse(
      MESSAGE_CODES.DATA_UPDATED,
      MessageType.SUCCESS,
      result,
    );
  }

  @Public()
  @Post('user/login/google')
  @ApiOperation({ summary: '[USER] Google login - returns token and account details' })
  @ApiBody({ type: LoginWithGoogleDto })
  @ApiResponse({ status: 200, description: 'Login successful - returns token and account details' })
  @ApiResponse({ status: 401, description: 'Invalid Google token' })
  @ApiResponse({ status: 403, description: 'Account suspended or inactive' })
  async userLoginGoogle(
    @Body() loginDto: LoginWithGoogleDto,
    @Request() req: Request,
  ): Promise<IApiResponse<AuthResult>> {
    const result = await this.auththenticationService.loginWithGoogle(
      loginDto.idToken,
      loginDto.deviceId,
      loginDto.fcmToken,
    );

    return createSuccessResponse(
      MESSAGE_CODES.AUTH_LOGIN_SUCCESS,
      MessageType.SUCCESS,
      result,
    );
  }

  @Public()
  @Post('user/login/facebook')
  @ApiOperation({ summary: '[USER] Facebook login - returns token and account details' })
  @ApiBody({ type: LoginWithFacebookDto })
  @ApiResponse({ status: 200, description: 'Login successful - returns token and account details' })
  @ApiResponse({ status: 401, description: 'Invalid Facebook token' })
  @ApiResponse({ status: 403, description: 'Account suspended or inactive' })
  async userLoginFacebook(
    @Body() loginDto: LoginWithFacebookDto,
    @Request() req: Request,
  ): Promise<IApiResponse<AuthResult>> {
    const result = await this.auththenticationService.loginWithFacebook(
      loginDto.accessToken,
      loginDto.deviceId,
      loginDto.fcmToken,
    );

    return createSuccessResponse(
      MESSAGE_CODES.AUTH_LOGIN_SUCCESS,
      MessageType.SUCCESS,
      result,
    );
  }

  @Post('user/logout')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth()
  @ApiOperation({ summary: '[USER] Logout' })
  @ApiResponse({ status: 200, description: 'Logout successful' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async userLogout(
    @Request() req: { headers: { authorization?: string } },
  ): Promise<IApiResponse<{ message: string }>> {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      throw new CustomException(
        MESSAGE_CODES.AUTH_TOKEN_INVALID,
        MessageType.ERROR,
      );
    }

    const token = authHeader.replace('Bearer ', '');
    if (!token) {
      throw new CustomException(
        MESSAGE_CODES.AUTH_TOKEN_REQUIRED,
        MessageType.ERROR,
      );
    }

    await this.logoutService.execute(token);

    return createSuccessResponse(
      MESSAGE_CODES.AUTH_LOGOUT_SUCCESS,
      MessageType.SUCCESS,
    );
  }

  @Public()
  @Post('driver/send-otp')
  @ApiOperation({ summary: '[DRIVER] Send OTP - Works for both new and existing drivers' })
  @ApiBody({ type: SendOtpDto })
  @ApiResponse({ status: 200, description: 'OTP sent' })
  async driverSendOtp(
    @Body() dto: SendOtpDto,
  ): Promise<IApiResponse<{ message: string }>> {
    const result = await this.auththenticationService.driverSendOtp(dto);
    
    return createSuccessResponse(
      MESSAGE_CODES.AUTH_OTP_SENT,
      MessageType.SUCCESS,
      result,
    );
  }

  @Public()
  @Post('driver/verify-otp')
  @ApiOperation({ summary: '[DRIVER] Verify OTP - Returns tokens and latest status' })
  @ApiBody({ type: VerifyOTPDto })
  @ApiResponse({ status: 200, description: 'OTP verified' })
  async driverVerifyOtp(
    @Body() dto: VerifyOTPDto,
  ): Promise<IApiResponse<{ message: string; tokens: TokenPair; latest: boolean }>> {
    const result = await this.auththenticationService.driverVerifyOtp(dto);
    
    return createSuccessResponse(
      MESSAGE_CODES.AUTH_LOGIN_SUCCESS,
      MessageType.SUCCESS,
      result,
    );
  }

  @Post('driver/logout')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth()
  @ApiOperation({ summary: '[DRIVER] Logout' })
  @ApiResponse({ status: 200, description: 'Logout successful' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async driverLogout(
    @Request() req: { headers: { authorization?: string } },
  ): Promise<IApiResponse<{ message: string }>> {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      throw new CustomException(
        MESSAGE_CODES.AUTH_TOKEN_INVALID,
        MessageType.ERROR,
      );
    }

    const token = authHeader.replace('Bearer ', '');
    if (!token) {
      throw new CustomException(
        MESSAGE_CODES.AUTH_TOKEN_REQUIRED,
        MessageType.ERROR,
      );
    }

    await this.logoutService.execute(token);

    return createSuccessResponse(
      MESSAGE_CODES.AUTH_LOGOUT_SUCCESS,
      MessageType.SUCCESS,
    );
  }



@Get('sessions')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get active sessions' })
  @ApiResponse({ status: 200, description: 'Active sessions retrieved' })
  async getActiveSessions(
    @CurrentUser() user: IUser,
  ): Promise<IApiResponse<any[]>> {
    const sessions = await this.sessionService.getActiveSessions(user.id);
    
    return createSuccessResponse(
      MESSAGE_CODES.DATA_RETRIEVED,
      MessageType.SUCCESS,
      sessions,
    );
  }

  @Post('logout-all')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Logout from all devices' })
  @ApiResponse({ status: 200, description: 'Logged out from all devices' })
  async logoutFromAllDevices(
    @CurrentUser() user: IUser,
  ): Promise<IApiResponse<{ message: string }>> {
    await this.sessionService.invalidateAllSessions(user.id);
    
    return createSuccessResponse(
      MESSAGE_CODES.AUTH_LOGOUT_SUCCESS,
      MessageType.SUCCESS,
      { message: 'Logged out from all devices' },
    );
  }

  @Post('refresh')
  @Public()
  @ApiOperation({ summary: 'Refresh access token' })
  @ApiBody({ schema: { properties: { refreshToken: { type: 'string' } } } })
  @ApiResponse({ status: 200, description: 'Token refreshed' })
  @ApiResponse({ status: 401, description: 'Invalid or expired refresh token' })
  async refreshToken(
    @Body('refreshToken') refreshToken: string,
  ): Promise<IApiResponse<any>> {
    if (!refreshToken) {
      throw new CustomException(
        { code: 'REFRESH_TOKEN_REQUIRED', message: 'Refresh token is required' },
        MessageType.ERROR,
      );
    }

    const account = await this.sessionService.refreshSession(refreshToken);
    const tokens = await this.tokenService.generateTokenPair(account);
    
    await this.sessionService.createSession(account, tokens);
    
    return createSuccessResponse(
      MESSAGE_CODES.AUTH_LOGIN_SUCCESS,
      MessageType.SUCCESS,
      tokens,
    );
  }

  @Get('me')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get current user profile and session status' })
  @ApiResponse({ status: 200, description: 'User profile retrieved' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getMe(
    @CurrentUser() user: IUser,
  ): Promise<IApiResponse<any>> {
    const result = await this.auththenticationService.getCurrentUserProfile(user.id);
    
    return createSuccessResponse(
      MESSAGE_CODES.DATA_RETRIEVED,
      MessageType.SUCCESS,
      result,
    );
  }
}


