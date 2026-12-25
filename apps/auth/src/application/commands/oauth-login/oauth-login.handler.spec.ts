
jest.mock('../../../infrastructure/prisma-auth.repository', () => ({
  PrismaAuthRepository: class PrismaAuthRepository {},
}));

import { RpcException } from '@nestjs/microservices';
import { OAuthLoginHandler } from './oauth-login.handler';
import { OAuthLoginCommand } from './oauth-login.command';
import { PrismaAuthRepository } from '../../../infrastructure/prisma-auth.repository';
import { JwtTokenService } from '../../../infrastructure/security/jwt-token.service';
import { TokenHashService } from '../../../infrastructure/security/token-hash.service';

describe('OAuthLoginHandler', () => {
  let handler: OAuthLoginHandler;

  let authRepository: {
    findOAuthAccount: jest.Mock;
    findByEmail: jest.Mock;
    createOAuthUser: jest.Mock;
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
    authRepository = {
      findOAuthAccount: jest.fn().mockResolvedValue(null),
      findByEmail: jest.fn().mockResolvedValue(null),
      createOAuthUser: jest.fn().mockResolvedValue(user),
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
      authRepository as unknown as PrismaAuthRepository,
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

    expect(authRepository.findOAuthAccount).toHaveBeenCalledWith(
      'GOOGLE',
      'google-123',
    );

    expect(authRepository.findByEmail).toHaveBeenCalledWith(
      'test@example.com',
    );

    expect(authRepository.createOAuthUser).toHaveBeenCalledWith({
      provider: 'GOOGLE',
      providerAccountId: 'google-123',
      email: 'test@example.com',
      name: 'Test User',
      avatarUrl: 'https://example.com/avatar.png',
    });

    expect(authRepository.createDevice).toHaveBeenCalledWith({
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

    expect(authRepository.findOAuthAccount).not.toHaveBeenCalled();
    expect(authRepository.findByEmail).not.toHaveBeenCalled();
    expect(authRepository.createOAuthUser).not.toHaveBeenCalled();
  });

  it('should login using an existing OAuth account', async () => {
    authRepository.findOAuthAccount.mockResolvedValue({
      user,
    });

    await handler.execute(new OAuthLoginCommand(commandData));

    expect(authRepository.findOAuthAccount).toHaveBeenCalledWith(
      'GOOGLE',
      'google-123',
    );

    expect(authRepository.findByEmail).not.toHaveBeenCalled();
    expect(authRepository.createOAuthUser).not.toHaveBeenCalled();
    expect(authRepository.createDevice).toHaveBeenCalled();
  });

  it('should reject linking OAuth account to an existing email', async () => {
    authRepository.findByEmail.mockResolvedValue(user);

    await expect(
      handler.execute(new OAuthLoginCommand(commandData)),
    ).rejects.toThrow(RpcException);

    expect(authRepository.createOAuthUser).not.toHaveBeenCalled();
    expect(authRepository.createDevice).not.toHaveBeenCalled();
  });

  it('should normalize email before searching and creating OAuth user', async () => {
    const data = {
      ...commandData,
      email: '  TEST@EXAMPLE.COM  ',
    };

    await handler.execute(new OAuthLoginCommand(data));

    expect(authRepository.findByEmail).toHaveBeenCalledWith(
      'test@example.com',
    );

    expect(authRepository.createOAuthUser).toHaveBeenCalledWith(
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

    expect(authRepository.createRefreshToken).toHaveBeenCalledWith(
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
        userAgent: undefined,
        ipAddress: undefined,
      }),
    );

    expect(authRepository.createDevice).toHaveBeenCalledWith({
      userId: user.id,
      name: 'Unknown device',
      userAgent: 'Unknown',
      ipAddress: 'Unknown',
    });
  });
});
