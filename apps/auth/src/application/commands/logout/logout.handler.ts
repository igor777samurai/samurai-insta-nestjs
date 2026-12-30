import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { UnauthorizedException } from '@nestjs/common';
import { TokenHashService } from '../../../infrastructure/security/token-hash.service';
import {
  PrismaSessionQueryRepository
} from '../../../infrastructure/persistence/query-repositories/prisma-session.query-repository';
import { PrismaSessionRepository } from '../../../infrastructure/persistence/repositories/prisma-session.repository';

export class LogoutCommand {
  constructor(
    public readonly refreshToken: string,
  ) {}
}

@CommandHandler(LogoutCommand)
export class LogoutHandler implements ICommandHandler<LogoutCommand> {
  constructor(
    private readonly sessionRepository: PrismaSessionRepository,
    private readonly sessionQueryRepository: PrismaSessionQueryRepository,
    private readonly tokenHashService: TokenHashService,
  ) {}

  async execute(command: LogoutCommand) {
      const { refreshToken } = command;

      if (!refreshToken) {
        throw new UnauthorizedException('Refresh token is required');
      }

      const tokenHash = this.tokenHashService.hash(refreshToken);

      const storedToken =
        await this.sessionQueryRepository.findRefreshTokenByHash(tokenHash);


      if (
        !storedToken ||
        storedToken.revokedAt ||
        storedToken.expiresAt <= new Date()
      ) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      await this.sessionRepository.revokeRefreshTokenByHash(tokenHash);

      return {
        message: 'Successfully logged out',
      };
  }
}