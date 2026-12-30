import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { JwtTokenService } from '../../../infrastructure/security/jwt-token.service';
import { TokenHashService } from '../../../infrastructure/security/token-hash.service';
import { RpcException } from '@nestjs/microservices';
import { PasswordHashService } from '../../../infrastructure/security/password-hash.service';
import {
  PrismaUserQueryRepository
} from '../../../infrastructure/persistence/query-repositories/prisma-user.query-repository';
import { PrismaSessionRepository } from '../../../infrastructure/persistence/repositories/prisma-session.repository';

export interface LoginData {
  email: string;
  password: string;
  userAgent: string | undefined;
  ipAddress: string | undefined;
}

export class LoginCommand {
  constructor(public readonly data: LoginData) {}
}

@CommandHandler(LoginCommand)
export class LoginHandler implements ICommandHandler<LoginCommand> {
  constructor(
    private readonly userQueryRepository: PrismaUserQueryRepository,
    private readonly sessionRepository: PrismaSessionRepository,
    private readonly jwtTokenService: JwtTokenService,
    private readonly tokenHashService: TokenHashService,
    private readonly passwordHashService: PasswordHashService,
  ) {}

  async execute(command: LoginCommand) {
    const { email, password, userAgent, ipAddress } = command.data;

    const user = await this.userQueryRepository.findByEmail(
      email.trim().toLowerCase(),
    );

    if (!user) {
      throw new RpcException({
        statusCode: 401,
        message: 'Invalid email or password',
      });
    }

    if (!user.passwordHash) {
      throw new RpcException({
        statusCode: 401,
        message: 'Invalid email or password',
      });
    }

    const isPasswordValid = await this.passwordHashService.verify(
      user.passwordHash,
      password,
    );

    if (!isPasswordValid) {
      throw new RpcException({
        statusCode: 401,
        message: 'Invalid email or password',
      });
    }

    if (!user.isEmailVerified) {
      throw new RpcException({
        statusCode: 403,
        message: 'Please verify your email before logging in',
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