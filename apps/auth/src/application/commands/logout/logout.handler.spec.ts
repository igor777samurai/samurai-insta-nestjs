jest.mock(
  '../../../infrastructure/persistence/query-repositories/prisma-session.query-repository',
  () => ({
    PrismaSessionQueryRepository: class PrismaSessionQueryRepository {},
  }),
);

jest.mock(
  '../../../infrastructure/persistence/repositories/prisma-session.repository',
  () => ({
    PrismaSessionRepository: class PrismaSessionRepository {},
  }),
);

import { UnauthorizedException } from '@nestjs/common';
import { LogoutCommand, LogoutHandler } from './logout.handler';
import { PrismaSessionQueryRepository } from '../../../infrastructure/persistence/query-repositories/prisma-session.query-repository';
import { PrismaSessionRepository } from '../../../infrastructure/persistence/repositories/prisma-session.repository';
import { TokenHashService } from '../../../infrastructure/security/token-hash.service';

describe('LogoutHandler', () => {
  let handler: LogoutHandler;

  let sessionQueryRepository: {
    findRefreshTokenByHash: jest.Mock;
  };

  let sessionRepository: {
    revokeRefreshTokenByHash: jest.Mock;
  };

  let tokenHashService: {
    hash: jest.Mock;
  };

  const refreshToken = 'test-refresh-token';
  const tokenHash = 'hashed-refresh-token';

  beforeEach(() => {
    sessionQueryRepository = {
      findRefreshTokenByHash: jest.fn(),
    };

    sessionRepository = {
      revokeRefreshTokenByHash: jest.fn(),
    };

    tokenHashService = {
      hash: jest.fn().mockReturnValue(tokenHash),
    };

    handler = new LogoutHandler(
      sessionRepository as unknown as PrismaSessionRepository,
      sessionQueryRepository as unknown as PrismaSessionQueryRepository,
      tokenHashService as unknown as TokenHashService,
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should revoke a valid refresh token', async () => {
    sessionQueryRepository.findRefreshTokenByHash.mockResolvedValue({
      tokenHash,
      revokedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
    });

    sessionRepository.revokeRefreshTokenByHash.mockResolvedValue({
      count: 1,
    });

    await expect(
      handler.execute(new LogoutCommand(refreshToken)),
    ).resolves.toEqual({
      message: 'Successfully logged out',
    });

    expect(tokenHashService.hash).toHaveBeenCalledWith(refreshToken);
    expect(
      sessionQueryRepository.findRefreshTokenByHash,
    ).toHaveBeenCalledWith(tokenHash);
    expect(
      sessionRepository.revokeRefreshTokenByHash,
    ).toHaveBeenCalledWith(tokenHash);
  });

  it('should reject an empty refresh token', async () => {
    await expect(
      handler.execute(new LogoutCommand('')),
    ).rejects.toThrow(UnauthorizedException);

    expect(
      sessionQueryRepository.findRefreshTokenByHash,
    ).not.toHaveBeenCalled();
  });

  it('should reject a token that does not exist', async () => {
    sessionQueryRepository.findRefreshTokenByHash.mockResolvedValue(null);

    await expect(
      handler.execute(new LogoutCommand(refreshToken)),
    ).rejects.toThrow(UnauthorizedException);

    expect(
      sessionRepository.revokeRefreshTokenByHash,
    ).not.toHaveBeenCalled();
  });

  it('should reject an already revoked token', async () => {
    sessionQueryRepository.findRefreshTokenByHash.mockResolvedValue({
      tokenHash,
      revokedAt: new Date(),
      expiresAt: new Date(Date.now() + 60_000),
    });

    await expect(
      handler.execute(new LogoutCommand(refreshToken)),
    ).rejects.toThrow(UnauthorizedException);

    expect(
      sessionRepository.revokeRefreshTokenByHash,
    ).not.toHaveBeenCalled();
  });

  it('should reject an expired token', async () => {
    sessionQueryRepository.findRefreshTokenByHash.mockResolvedValue({
      tokenHash,
      revokedAt: null,
      expiresAt: new Date(Date.now() - 60_000),
    });

    await expect(
      handler.execute(new LogoutCommand(refreshToken)),
    ).rejects.toThrow(UnauthorizedException);

    expect(
      sessionRepository.revokeRefreshTokenByHash,
    ).not.toHaveBeenCalled();
  });
});