import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';

import { AuthMessageController } from './api/controllers/auth.message-controller';
import { PrismaModule } from '../../../core/prisma.module';
import { PrismaAuthRepository } from './infrastructure/prisma-auth.repository';
import { JwtTokenService } from './infrastructure/security/jwt-token.service';
import { RegisterUserHandler } from './application/commands/register-user/register-user.handler';
import { LoginHandler } from './application/commands/login/login.handler';
import { TokenHashService } from './infrastructure/security/token-hash.service';
import { LogoutHandler } from './application/commands/logout/logout.handler';
import { GetMeHandler } from './application/queries/get-me/get-me.handler';
import { EmailVerificationService } from './infrastructure/security/email-verification.service';
import { VerifyEmailHandler } from './application/commands/verify-email/verify-email.handler';
import { NodemailerService } from './infrastructure/email/nodemailer.service';
import { ForgotPasswordHandler } from './application/commands/forgot-password/forgot-password.handler';
import { PasswordResetService } from './infrastructure/security/password-reset.service';
import { PasswordHashService } from './infrastructure/security/password-hash.service';
import { RecaptchaService } from './infrastructure/security/recaptcha.service';
import { VerifyActiveSessionHandler } from './application/queries/verify-active-session/verify-active-session.handler';
import { GetUserDevicesHandler } from './application/queries/get-user-devices/get-user-devices.handler';
import { RevokeDeviceSessionHandler } from './application/commands/revoke-device/revoke-device-session.handler';
import { RevokeOtherDeviceSessionsHandler } from './application/commands/revoke-other-device/revoke-other-device-sessions.handler';
import { OAuthLoginHandler } from './application/commands/oauth-login/oauth-login.handler';
import { ResetPasswordHandler } from './application/commands/reset-password/reset-password.handler';
import { GetUserIdByEmailHandler } from './application/queries/get-user-id-by-email/get-user-id-by-email.handler';
import { DeleteAccountHandler } from './application/commands/delete-account/delete-account.handler';
import { GetUsersCountHandler } from './application/queries/get-users-count/get-users-count.handler';
import { GetCountriesHandler } from './application/queries/get-countries/get-countries.handler';
import { GetCitiesByCountryHandler } from './application/queries/get-cities-by-country/get-cities-by-country.handler';
import { GetPublicProfileHandler } from './application/queries/get-public-profile/get-public-profile.handler';
import { GetMyProfileHandler } from './application/queries/get-my-profile/get-my-profile.handler';
import { UpdateProfileHandler } from './application/commands/update-profile/update-profile.handler';
import { UpdateAvatarHandler } from './application/commands/update-avatar/update-avatar.handler';
import { DeleteAvatarHandler } from './application/commands/delete-avatar/delete-avatar.handler';
import { PrismaSessionRepository } from './infrastructure/persistence/repositories/prisma-session.repository';
import { PrismaUserRepository } from './infrastructure/persistence/repositories/prisma-user.repository';
import { PrismaOAuthRepository } from './infrastructure/persistence/repositories/prisma-oauth.repository';
import { PrismaUserQueryRepository } from './infrastructure/persistence/query-repositories/prisma-user.query-repository';
import { PrismaSessionQueryRepository } from './infrastructure/persistence/query-repositories/prisma-session.query-repository';
import { PrismaLocationQueryRepository } from './infrastructure/persistence/query-repositories/prisma-location.query-repository';
import { PrismaEmailVerificationRepository } from './infrastructure/persistence/repositories/prisma-email-verification.repository';
import { PrismaPasswordResetRepository } from './infrastructure/persistence/repositories/prisma-password-reset.repository';
import { PrismaEmailVerificationQueryRepository } from './infrastructure/persistence/query-repositories/prisma-email-verification.query-repository';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    CqrsModule,
    PrismaModule,

    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
        signOptions: {
          expiresIn: '15m',
        },
      }),
    }),
  ],
  controllers: [AuthMessageController],
  providers: [
    PrismaAuthRepository,

    PrismaUserRepository,
    PrismaSessionRepository,
    PrismaPasswordResetRepository,
    PrismaEmailVerificationRepository,
    PrismaOAuthRepository,
    PrismaEmailVerificationQueryRepository,
    PrismaUserQueryRepository,
    PrismaSessionQueryRepository,
    PrismaLocationQueryRepository,

    JwtTokenService,
    TokenHashService,
    EmailVerificationService,
    NodemailerService,
    PasswordResetService,
    PasswordHashService,
    RecaptchaService,

    RegisterUserHandler,
    LoginHandler,
    LogoutHandler,
    VerifyEmailHandler,
    ForgotPasswordHandler,
    VerifyActiveSessionHandler,
    GetUserDevicesHandler,
    RevokeDeviceSessionHandler,
    RevokeOtherDeviceSessionsHandler,
    OAuthLoginHandler,
    ResetPasswordHandler,
    GetMeHandler,

    GetUsersCountHandler,
    GetUserIdByEmailHandler,
    DeleteAccountHandler,

    GetCountriesHandler,
    GetCitiesByCountryHandler,
    GetPublicProfileHandler,
    GetMyProfileHandler,
    UpdateProfileHandler,
    UpdateAvatarHandler,
    DeleteAvatarHandler,
  ],
})
export class AuthModule {}
