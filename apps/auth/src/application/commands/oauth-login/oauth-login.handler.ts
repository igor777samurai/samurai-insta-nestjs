import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { RpcException } from '@nestjs/microservices';
import { JwtTokenService } from '../../../infrastructure/security/jwt-token.service';
import { TokenHashService } from '../../../infrastructure/security/token-hash.service';
import { PrismaOAuthRepository } from '../../../infrastructure/persistence/repositories/prisma-oauth.repository';
import {
  PrismaUserQueryRepository
} from '../../../infrastructure/persistence/query-repositories/prisma-user.query-repository';
import { PrismaSessionRepository } from '../../../infrastructure/persistence/repositories/prisma-session.repository';

export interface OAuthLoginData {
  provider: 'GOOGLE' | 'GITHUB';
  providerAccountId: string;
  email: string;
  emailVerified: boolean;
  name: string;
  avatarUrl?: string | null;
  userAgent: string;
  ipAddress: string;
}

export class OAuthLoginCommand {
  constructor(public readonly data: OAuthLoginData) {}
}

@CommandHandler(OAuthLoginCommand)
export class OAuthLoginHandler
  implements ICommandHandler<OAuthLoginCommand>
{
  constructor(
    private readonly oauthRepository: PrismaOAuthRepository,
    private readonly userQueryRepository: PrismaUserQueryRepository,
    private readonly sessionRepository: PrismaSessionRepository,
    private readonly jwtTokenService: JwtTokenService,
    private readonly tokenHashService: TokenHashService,
  ) {}

  async execute(command: OAuthLoginCommand) {
    const {
      provider,
      providerAccountId,
      email,
      emailVerified,
      name,
      avatarUrl,
      userAgent,
      ipAddress,
    } = command.data;

    if (!emailVerified) { 
      throw new RpcException({
        statusCode: 403,
        message: 'Your email address must be verified by the OAuth provider.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    let oauthAccount = await this.userQueryRepository.findOAuthAccount(
      provider,
      providerAccountId,
    );

    let user;

    if (oauthAccount) {
      user = oauthAccount.user;
    } else {
      const existingUser = await this.userQueryRepository.findByEmail(
        normalizedEmail,
      );

      if (existingUser) {
        throw new RpcException({
          statusCode: 409,
          message:
            'An account with this email already exists. Please log in using your existing method.',
        });
      }

      user = await this.oauthRepository.createOAuthUser({
        provider,
        providerAccountId,
        email: normalizedEmail,
        name,
        avatarUrl,
      });
    }

    const device = await this.sessionRepository.createDevice({
      userId: user.id,
      name: userAgent || 'Unknown device',
      userAgent: userAgent || 'Unknown',
      ipAddress: ipAddress || 'Unknown',
    });

    const payload = {
      sub: user.id,
      email: user.email,
      sessionId: device.id,
    };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtTokenService.generateAccessToken(payload),
      this.jwtTokenService.generateRefreshToken(payload),
    ]);

    const tokenHash = this.tokenHashService.hash(refreshToken);

    await this.sessionRepository.createRefreshToken({
      tokenHash,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      userId: user.id,
      deviceId: device.id,
    });

    return {
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        email: user.email,
        avatarUrl: user.avatarUrl,
        isEmailVerified: user.isEmailVerified,
        createdAt: user.createdAt,
      },
      accessToken,
      refreshToken,
    };
  }
}