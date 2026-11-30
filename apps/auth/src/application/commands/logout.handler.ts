import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { UnauthorizedException } from '@nestjs/common';

import { LogoutCommand } from './logout.command';
import { PrismaAuthRepository } from '../../infrastructure/prisma-auth.repository';
import { TokenHashService } from '../../infrastructure/security/token-hash.service';

@CommandHandler(LogoutCommand)
export class LogoutHandler implements ICommandHandler<LogoutCommand> {
  constructor(
    private readonly authRepository: PrismaAuthRepository,
    private readonly tokenHashService: TokenHashService,
  ) {}

  async execute(command: LogoutCommand) {
    console.log('[AUTH LOGOUT] Handler started');

    try {
      const { refreshToken } = command;

      if (!refreshToken) {
        throw new UnauthorizedException('Refresh token is required');
      }

      const tokenHash = this.tokenHashService.hash(refreshToken);
      console.log('[LOGOUT] Refresh hash:', tokenHash);
      console.log('[AUTH LOGOUT] Token hashed');

      const storedToken =
        await this.authRepository.findRefreshTokenByHash(tokenHash);

      console.log('[AUTH LOGOUT] Token lookup:', !!storedToken);

      if (
        !storedToken ||
        storedToken.revokedAt ||
        storedToken.expiresAt <= new Date()
      ) {
        throw new UnauthorizedException('Invalid refresh token');
      }

      await this.authRepository.revokeRefreshTokenByHash(tokenHash);

      console.log('[AUTH LOGOUT] Token revoked');

      return {
        message: 'Successfully logged out',
      };
    } catch (error) {
      console.error('[AUTH LOGOUT] Handler failed:', error);
      throw error;
    }
  }

  // async execute(command: LogoutCommand) {
  //   const { refreshToken } = command;
  //
  //   if (!refreshToken) {
  //     throw new UnauthorizedException('Refresh token is required');
  //   }
  //
  //   const tokenHash = this.tokenHashService.hash(refreshToken);
  //
  //   const storedToken =
  //     await this.authRepository.findRefreshTokenByHash(tokenHash);
  //
  //   if (
  //     !storedToken ||
  //     storedToken.revokedAt ||
  //     storedToken.expiresAt <= new Date()
  //   ) {
  //     throw new UnauthorizedException('Invalid refresh token');
  //   }
  //
  //   await this.authRepository.revokeRefreshTokenByHash(tokenHash);
  //
  //   return {
  //     message: 'Successfully logged out',
  //   };
  // }
}