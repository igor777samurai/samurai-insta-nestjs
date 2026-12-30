import { RpcException } from '@nestjs/microservices';
import {
  OAuthLoginCommand,
  OAuthLoginHandler,
} from './oauth-login.handler';

import type { PrismaOAuthRepository } from '../../../infrastructure/persistence/repositories/prisma-oauth.repository';
import type { PrismaUserQueryRepository } from '../../../infrastructure/persistence/query-repositories/prisma-user.query-repository';
import type { PrismaSessionRepository } from '../../../infrastructure/persistence/repositories/prisma-session.repository';
import type { JwtTokenService } from '../../../infrastructure/security/jwt-token.service';
import type { TokenHashService } from '../../../infrastructure/security/token-hash.service';

describe('OAuthLoginHandler', () => {
  let handler: OAuthLoginHandler;

  let oauthRepository: {
    createOAuthUser: jest.Mock;
  };

  let userQueryRepository: {
    findByEmail: jest.Mock;
    findOAuthAccount: jest.Mock;
  };

  let sessionRepository: {
    createDevice: jest.Mock;
    createRefreshToken: jest.Mock;
  };

  let jwtTokenService: {
    generateAccessToken: jest.Mock;
    generateRefreshToken: jest.Mock;
  };

  let tokenHashService: {
    hash: jest.Mock;
  };

  const user = {
    id: 1,
    username: 'testuser',
    name: 'Test User',
    email: 'test@example.com',
    avatarUrl: 'https://example.com/avatar.png',
  };

  const device = { id: 10 };
  const accessToken = 'test-access-token';
  const refreshToken = 'test-refresh-token';
  const refreshTokenHash = 'hashed-refresh-token';

  const commandData = {
    provider: 'GOOGLE' as const,
    providerAccountId: 'google-123',
    email: 'test@example.com',
    emailVerified: true,
    name: 'Test User',
    avatarUrl: 'https://example.com/avatar.png',
    userAgent: 'Chrome',
    ipAddress: '127.0.0.1',
  };

  beforeEach(() => {
    oauthRepository = {
      createOAuthUser: jest.fn().mockResolvedValue(user),
    };

    userQueryRepository = {
      findOAuthAccount: jest.fn().mockResolvedValue(null),
      findByEmail: jest.fn().mockResolvedValue(null),
    };

    sessionRepository = {
      createDevice: jest.fn().mockResolvedValue(device),
      createRefreshToken: jest.fn().mockResolvedValue(undefined),
    };

    jwtTokenService = {
      generateAccessToken: jest.fn().mockResolvedValue(accessToken),
      generateRefreshToken: jest.fn().mockResolvedValue(refreshToken),
    };

    tokenHashService = {
      hash: jest.fn().mockReturnValue(refreshTokenHash),
    };

    handler = new OAuthLoginHandler(
      oauthRepository as unknown as PrismaOAuthRepository,
      userQueryRepository as unknown as PrismaUserQueryRepository,
      sessionRepository as unknown as PrismaSessionRepository,
      jwtTokenService as unknown as JwtTokenService,
      tokenHashService as unknown as TokenHashService,
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should create an OAuth user and login successfully', async () => {
    await expect(
      handler.execute(new OAuthLoginCommand(commandData)),
    ).resolves.toEqual({
      user,
      accessToken,
      refreshToken,
    });

    expect(userQueryRepository.findOAuthAccount).toHaveBeenCalledWith(
      'GOOGLE',
      'google-123',
    );

    expect(userQueryRepository.findByEmail).toHaveBeenCalledWith(
      'test@example.com',
    );

    expect(oauthRepository.createOAuthUser).toHaveBeenCalledWith({
      provider: 'GOOGLE',
      providerAccountId: 'google-123',
      email: 'test@example.com',
      name: 'Test User',
      avatarUrl: 'https://example.com/avatar.png',
    });

    expect(sessionRepository.createDevice).toHaveBeenCalledWith({
      userId: user.id,
      name: 'Chrome',
      userAgent: 'Chrome',
      ipAddress: '127.0.0.1',
    });
  });

  it('should reject login when OAuth email is not verified', async () => {
    await expect(
      handler.execute(
        new OAuthLoginCommand({
          ...commandData,
          emailVerified: false,
        }),
      ),
    ).rejects.toThrow(RpcException);

    expect(userQueryRepository.findOAuthAccount).not.toHaveBeenCalled();
    expect(userQueryRepository.findByEmail).not.toHaveBeenCalled();
    expect(oauthRepository.createOAuthUser).not.toHaveBeenCalled();
  });

  it('should login using an existing OAuth account', async () => {
    userQueryRepository.findOAuthAccount.mockResolvedValue({
      user,
    });

    await handler.execute(new OAuthLoginCommand(commandData));

    expect(userQueryRepository.findOAuthAccount).toHaveBeenCalledWith(
      'GOOGLE',
      'google-123',
    );

    expect(userQueryRepository.findByEmail).not.toHaveBeenCalled();
    expect(oauthRepository.createOAuthUser).not.toHaveBeenCalled();
    expect(sessionRepository.createDevice).toHaveBeenCalled();
  });

  it('should reject linking OAuth account to an existing email', async () => {
    userQueryRepository.findByEmail.mockResolvedValue(user);

    await expect(
      handler.execute(new OAuthLoginCommand(commandData)),
    ).rejects.toThrow(RpcException);

    expect(oauthRepository.createOAuthUser).not.toHaveBeenCalled();
    expect(sessionRepository.createDevice).not.toHaveBeenCalled();
  });

  it('should normalize email before searching and creating OAuth user', async () => {
    const data = {
      ...commandData,
      email: '  TEST@EXAMPLE.COM  ',
    };

    await handler.execute(new OAuthLoginCommand(data));

    expect(userQueryRepository.findByEmail).toHaveBeenCalledWith(
      'test@example.com',
    );

    expect(oauthRepository.createOAuthUser).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'test@example.com',
      }),
    );
  });

  it('should generate tokens and save refresh token hash', async () => {
    await handler.execute(new OAuthLoginCommand(commandData));

    const expectedPayload = {
      sub: user.id,
      email: user.email,
      sessionId: device.id,
    };

    expect(jwtTokenService.generateAccessToken).toHaveBeenCalledWith(
      expectedPayload,
    );

    expect(jwtTokenService.generateRefreshToken).toHaveBeenCalledWith(
      expectedPayload,
    );

    expect(tokenHashService.hash).toHaveBeenCalledWith(refreshToken);

    expect(sessionRepository.createRefreshToken).toHaveBeenCalledWith(
      expect.objectContaining({
        tokenHash: refreshTokenHash,
        userId: user.id,
        deviceId: device.id,
        expiresAt: expect.any(Date),
      }),
    );
  });

  it('should return user information and generated tokens', async () => {
    const result = await handler.execute(
      new OAuthLoginCommand(commandData),
    );

    expect(result).toEqual({
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        email: user.email,
        avatarUrl: user.avatarUrl,
      },
      accessToken,
      refreshToken,
    });
  });

  it('should use fallback device information when values are missing', async () => {
    await handler.execute(
      new OAuthLoginCommand({
        ...commandData,
        userAgent: '',
        ipAddress: '',
      }),
    );

    expect(sessionRepository.createDevice).toHaveBeenCalledWith({
      userId: user.id,
      name: 'Unknown device',
      userAgent: 'Unknown',
      ipAddress: 'Unknown',
    });
  });
});