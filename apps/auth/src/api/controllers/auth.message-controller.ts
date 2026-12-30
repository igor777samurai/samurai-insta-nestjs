import { Controller } from '@nestjs/common';
import { MessagePattern, Payload, RpcException } from '@nestjs/microservices';
import { CommandBus, QueryBus } from '@nestjs/cqrs';

import { RegisterDto } from '../dto/register.dto';
import { LoginDto } from '../dto/login.dto';

import { JwtTokenService } from '../../infrastructure/security/jwt-token.service';
import {GetCountriesQuery} from "../../application/queries/get-countries/get-countries.handler";
import {GetCitiesByCountryQuery} from "../../application/queries/get-cities-by-country/get-cities-by-country.handler";
import {GetPublicProfileQuery} from "../../application/queries/get-public-profile/get-public-profile.handler";
import {GetMyProfileQuery} from "../../application/queries/get-my-profile/get-my-profile.handler";
import {UpdateProfileCommand, type UpdateProfilePayload} from "../../application/commands/update-profile/update-profile.handler";
import {UpdateAvatarCommand} from "../../application/commands/update-avatar/update-avatar.handler";
import {DeleteAvatarCommand} from "../../application/commands/delete-avatar/delete-avatar.handler";
import { LoginCommand } from '../../application/commands/login/login.handler';
import { LogoutCommand } from '../../application/commands/logout/logout.handler';
import { ForgotPasswordCommand } from '../../application/commands/forgot-password/forgot-password.handler';
import { DeleteAccountCommand } from '../../application/commands/delete-account/delete-account.handler';
import { RegisterUserCommand } from '../../application/commands/register-user/register-user.handler';
import {
  VerifyActiveSessionQuery
} from '../../application/queries/verify-active-session/verify-active-session.handler';
import { GetMeQuery } from '../../application/queries/get-me/get-me.handler';
import { GetUserDevicesQuery } from '../../application/queries/get-user-devices/get-user-devices.handler';
import { RevokeDeviceSessionCommand } from '../../application/commands/revoke-device/revoke-device-session.handler';
import {
  RevokeOtherDeviceSessionsCommand
} from '../../application/commands/revoke-other-device/revoke-other-device-sessions.handler';
import { VerifyEmailCommand } from '../../application/commands/verify-email/verify-email.handler';
import { ResetPasswordCommand } from '../../application/commands/reset-password/reset-password.handler';
import { OAuthLoginCommand } from '../../application/commands/oauth-login/oauth-login.handler';
import { GetUsersCountQuery } from '../../application/queries/get-users-count/get-users-count.handler';
import { GetUserIdByEmailQuery } from '../../application/queries/get-user-id-by-email/get-user-id-by-email.handler';


@Controller()
export class AuthMessageController {
  constructor(private readonly commandBus: CommandBus, private readonly queryBus: QueryBus,  private readonly jwtTokenService: JwtTokenService) {}

  @MessagePattern({ cmd: 'auth.ping' })
  ping() {
    console.log('[AUTH] Received auth.ping');

    const response = {
      status: 'ok',
      service: 'auth',
      message: 'Auth microservice is alive',
      timestamp: new Date().toISOString(),
    };

    console.log('[AUTH] Sending ping response:', response);

    return response;
  }

  @MessagePattern({ cmd: 'auth.register' })
  register(@Payload() dto: RegisterDto) {
    return this.commandBus.execute(
      new RegisterUserCommand({
        username: dto.username,
        email: dto.email,
        password: dto.password,
        passwordConfirmation: dto.passwordConfirmation,
        acceptedTerms: dto.acceptedTerms,
      }),
    );
  }

  @MessagePattern({ cmd: 'auth.login' })
  login(@Payload() dto: LoginDto) {
    return this.commandBus.execute(
      new LoginCommand({
        email: dto.email,
        password: dto.password,
        userAgent: dto.userAgent ?? 'Unknown',
        ipAddress: dto.ipAddress ?? 'Unknown',
      }),
    );
  }

  @MessagePattern({ cmd: 'auth.logout' })
  logout(@Payload() data: { refreshToken: string }) {
    return this.commandBus.execute(
      new LogoutCommand(data.refreshToken),
    );
  }

  @MessagePattern({ cmd: 'auth.verify-access-token' })
  async verifyAccessToken(
    @Payload() data: { accessToken: string },
  ) {
    const payload = await this.jwtTokenService.verifyAccessToken(
      data.accessToken,
    );

    const isSessionActive = await this.queryBus.execute(
      new VerifyActiveSessionQuery(payload.sub, payload.sessionId),
    );

    if (!isSessionActive) {
      throw new RpcException({
        statusCode: 401,
        message: 'Session has been revoked',
      });
    }

    return payload;
  }

  @MessagePattern({ cmd: 'auth.me' })
  async getMe(@Payload() data: { userId: number }) {
    return this.queryBus.execute(
      new GetMeQuery(data.userId),
    );
  }

  @MessagePattern({ cmd: 'auth.get-devices' })
  async getDevices(@Payload() data: { userId: number }) {
    return this.queryBus.execute(
      new GetUserDevicesQuery(data.userId),
    );
  }

  @MessagePattern({ cmd: 'auth.revoke-device-session' })
  async revokeDeviceSession(
    @Payload() data: { deviceId: number; userId: number },
  ) {
    return this.commandBus.execute(
      new RevokeDeviceSessionCommand(data.deviceId, data.userId),
    );
  }

  @MessagePattern({ cmd: 'auth.revoke-other-device-sessions' })
  async revokeOtherDeviceSessions(
    @Payload() data: {
      userId: number;
      currentDeviceId: number;
    },
  ) {
    return this.commandBus.execute(
      new RevokeOtherDeviceSessionsCommand(
        data.userId,
        data.currentDeviceId,
      ),
    );
  }

  @MessagePattern({ cmd: 'auth.verify-email' })
  async verifyEmail(@Payload() data: { token: string }) {
    return this.commandBus.execute(
      new VerifyEmailCommand(data.token),
    );
  }

  @MessagePattern({ cmd: 'auth.forgot-password' })
  async forgotPassword(
    @Payload() data: { email: string; recaptchaToken: string },
  ) {
    await this.commandBus.execute(
      new ForgotPasswordCommand(data.email, data.recaptchaToken),
    );

    return {
      message:
        'If an account with this email exists, a password reset link has been sent.',
    };
  }

  @MessagePattern({ cmd: 'auth.reset-password' })
  async resetPassword(
    @Payload() data: {
      token: string;
      newPassword: string;
    },
  ) {
    await this.commandBus.execute(
      new ResetPasswordCommand(data.token, data.newPassword),
    );

    return {
      message: 'Password has been reset successfully',
    };
  }

  @MessagePattern({ cmd: 'auth.oauth-login' })
  async oauthLogin(
    @Payload()
    data: {
      provider: 'GOOGLE' | 'GITHUB';
      providerAccountId: string;
      email: string;
      emailVerified: boolean;
      name: string;
      avatarUrl?: string | null;
      userAgent?: string;
      ipAddress?: string;
    },
  ) {
    return this.commandBus.execute(
      new OAuthLoginCommand({
        ...data,
        userAgent: data.userAgent ?? 'Unknown',
        ipAddress: data.ipAddress ?? 'Unknown',
      }),
    );
  }

  @MessagePattern({ cmd: 'auth.get-users-count' })
  async getUsersCount() {
    return this.queryBus.execute(new GetUsersCountQuery());
  }

  @MessagePattern({ cmd: 'auth.get-user-id-by-email' })
  async getUserIdByEmail(@Payload() data: { email: string }) {
    return this.queryBus.execute(new GetUserIdByEmailQuery(data.email));
  }

  @MessagePattern({ cmd: 'auth.delete-account' })
  async deleteAccount(@Payload() data: { userId: number }) {
    return this.commandBus.execute(new DeleteAccountCommand(data.userId));
  }

  @MessagePattern({ cmd: 'auth.get-countries' })
  getCountries(@Payload() data: { search?: string }) {
    return this.queryBus.execute(new GetCountriesQuery(data?.search));
  }

  @MessagePattern({ cmd: 'auth.get-cities-by-country' })
  getCitiesByCountry(@Payload() data: { countryId: number; search?: string }) {
    return this.queryBus.execute(
        new GetCitiesByCountryQuery(data.countryId, data.search),
    );
  }

  @MessagePattern({ cmd: 'auth.get-public-profile' })
  getPublicProfile(@Payload() data: { userId: number }) {
    return this.queryBus.execute(new GetPublicProfileQuery(data.userId));
  }

  @MessagePattern({ cmd: 'auth.get-my-profile' })
  getMyProfile(@Payload() data: { userId: number }) {
    return this.queryBus.execute(new GetMyProfileQuery(data.userId));
  }

  @MessagePattern({ cmd: 'auth.update-profile' })
  updateProfile(@Payload() data: UpdateProfilePayload) {
    return this.commandBus.execute(new UpdateProfileCommand(data));
  }

  @MessagePattern({ cmd: 'auth.update-avatar' })
  updateAvatar(
      @Payload()
      data: { userId: number; avatarUrl: string; avatarFileKey: string },
  ) {
    return this.commandBus.execute(
        new UpdateAvatarCommand(data.userId, data.avatarUrl, data.avatarFileKey),
    );
  }

  @MessagePattern({ cmd: 'auth.delete-avatar' })
  deleteAvatar(@Payload() data: { userId: number }) {
    return this.commandBus.execute(new DeleteAvatarCommand(data.userId));
  }

}