jest.mock('../../../infrastructure/prisma-auth.repository', () => ({
  PrismaAuthRepository: class PrismaAuthRepository {},
}));

import { UnauthorizedException } from '@nestjs/common';
import { LogoutHandler } from './logout.handler';
import { LogoutCommand } from './logout.command';
import { PrismaAuthRepository } from '../../../infrastructure/prisma-auth.repository';
import { TokenHashService } from '../../../infrastructure/security/token-hash.service';

describe('LogoutHandler', () => {


  let handler: LogoutHandler;

  let authRepository: {
    findRefreshTokenByHash: jest.Mock;
    revokeRefreshTokenByHash: jest.Mock;
  };

  let tokenHashService: {
    hash: jest.Mock;
  };

  const refreshToken = 'test-refresh-token';
  const tokenHash = 'hashed-refresh-token';

  beforeEach(() => {
    authRepository = {
      findRefreshTokenByHash: jest.fn(),
      revokeRefreshTokenByHash: jest.fn(),
    };

    tokenHashService = {
      hash: jest.fn().mockReturnValue(tokenHash),
    };

    handler = new LogoutHandler(
      authRepository as unknown as PrismaAuthRepository,
      tokenHashService as unknown as TokenHashService,
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should revoke a valid refresh token', async () => {
    authRepository.findRefreshTokenByHash.mockResolvedValue({
      tokenHash,
      revokedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
    });

    authRepository.revokeRefreshTokenByHash.mockResolvedValue({ count: 1 });

    await expect(
      handler.execute(new LogoutCommand(refreshToken)),
    ).resolves.toEqual({
      message: 'Successfully logged out',
    });

    expect(tokenHashService.hash).toHaveBeenCalledWith(refreshToken);
    expect(authRepository.findRefreshTokenByHash).toHaveBeenCalledWith(tokenHash);
    expect(authRepository.revokeRefreshTokenByHash).toHaveBeenCalledWith(tokenHash);
  });

  it('should reject an empty refresh token', async () => {
    await expect(
      handler.execute(new LogoutCommand('')),
    ).rejects.toThrow(UnauthorizedException);

    expect(authRepository.findRefreshTokenByHash).not.toHaveBeenCalled();
  });

  it('should reject a token that does not exist', async () => {
    authRepository.findRefreshTokenByHash.mockResolvedValue(null);

    await expect(
      handler.execute(new LogoutCommand(refreshToken)),
    ).rejects.toThrow(UnauthorizedException);

    expect(authRepository.revokeRefreshTokenByHash).not.toHaveBeenCalled();
  });

  it('should reject an already revoked token', async () => {
    authRepository.findRefreshTokenByHash.mockResolvedValue({
      tokenHash,
      revokedAt: new Date(),
      expiresAt: new Date(Date.now() + 60_000),
    });

    await expect(
      handler.execute(new LogoutCommand(refreshToken)),
    ).rejects.toThrow(UnauthorizedException);

    expect(authRepository.revokeRefreshTokenByHash).not.toHaveBeenCalled();
  });

  it('should reject an expired token', async () => {
    authRepository.findRefreshTokenByHash.mockResolvedValue({
      tokenHash,
      revokedAt: null,
      expiresAt: new Date(Date.now() - 60_000),
    });

    await expect(
      handler.execute(new LogoutCommand(refreshToken)),
    ).rejects.toThrow(UnauthorizedException);

    expect(authRepository.revokeRefreshTokenByHash).not.toHaveBeenCalled();
  });
});
