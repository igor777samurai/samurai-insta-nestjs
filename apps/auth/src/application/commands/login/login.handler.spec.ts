import { PrismaUserQueryRepository } from '../../../infrastructure/persistence/query-repositories/prisma-user.query-repository';

jest.mock(
  '../../../infrastructure/persistence/query-repositories/prisma-user.query-repository',
  () => ({
    PrismaUserQueryRepository: class PrismaUserQueryRepository {},
  }),
);

jest.mock(
  '../../../infrastructure/persistence/repositories/prisma-session.repository',
  () => ({
    PrismaSessionRepository: class PrismaSessionRepository {},
  }),
);

import { RpcException } from '@nestjs/microservices';
import { LoginCommand, LoginHandler } from './login.handler';
import { PrismaSessionRepository } from '../../../infrastructure/persistence/repositories/prisma-session.repository';
import { JwtTokenService } from '../../../infrastructure/security/jwt-token.service';
import { TokenHashService } from '../../../infrastructure/security/token-hash.service';
import { PasswordHashService } from '../../../infrastructure/security/password-hash.service';

describe('LoginHandler', () => {
  let handler: LoginHandler;

  let userQueryRepository: {
    findByEmail: jest.Mock;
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

  let passwordHashService: {
    verify: jest.Mock;
  };

  const user = {
    id: 1,
    username: 'testuser',
    name: 'testuser',
    email: 'test@example.com',
    avatarUrl: null,
    passwordHash: 'stored-password-hash',
    isEmailVerified: true,
    createdAt: new Date('2026-01-01T10:00:00.000Z'),
  };

  const device = { id: 10 };

  const accessToken = 'test-access-token';
  const refreshToken = 'test-refresh-token';
  const refreshTokenHash = 'hashed-refresh-token';

  beforeEach(() => {
    userQueryRepository = {
      findByEmail: jest.fn(),
    };

    sessionRepository = {
      createDevice: jest.fn(),
      createRefreshToken: jest.fn(),
    };

    jwtTokenService = {
      generateAccessToken: jest.fn().mockResolvedValue(accessToken),
      generateRefreshToken: jest.fn().mockResolvedValue(refreshToken),
    };

    tokenHashService = {
      hash: jest.fn().mockReturnValue(refreshTokenHash),
    };

    passwordHashService = {
      verify: jest.fn().mockResolvedValue(true),
    };

    handler = new LoginHandler(
      userQueryRepository as unknown as PrismaUserQueryRepository,
      sessionRepository as unknown as PrismaSessionRepository,
      jwtTokenService as unknown as JwtTokenService,
      tokenHashService as unknown as TokenHashService,
      passwordHashService as unknown as PasswordHashService,
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should login successfully with valid credentials', async () => {
    userQueryRepository.findByEmail.mockResolvedValue(user);
    sessionRepository.createDevice.mockResolvedValue(device);

    await expect(
      handler.execute(
        new LoginCommand({
          email: 'test@example.com',
          password: 'Password123',
          userAgent: 'Chrome',
          ipAddress: '127.0.0.1',
        }),
      ),
    ).resolves.toEqual({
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
    });

    expect(passwordHashService.verify).toHaveBeenCalledWith(
      user.passwordHash,
      'Password123',
    );

    expect(sessionRepository.createDevice).toHaveBeenCalledWith({
      userId: user.id,
      name: 'Chrome',
      userAgent: 'Chrome',
      ipAddress: '127.0.0.1',
    });

    expect(jwtTokenService.generateAccessToken).toHaveBeenCalledWith({
      sub: user.id,
      email: user.email,
      sessionId: device.id,
    });

    expect(jwtTokenService.generateRefreshToken).toHaveBeenCalledWith({
      sub: user.id,
      email: user.email,
      sessionId: device.id,
    });

    expect(sessionRepository.createRefreshToken).toHaveBeenCalledWith(
      expect.objectContaining({
        tokenHash: refreshTokenHash,
        userId: user.id,
        deviceId: device.id,
        expiresAt: expect.any(Date),
      }),
    );
  });

  it('should normalize email before searching for user', async () => {
    userQueryRepository.findByEmail.mockResolvedValue(null);

    await expect(
      handler.execute(
        new LoginCommand({
          email: '  TEST@EXAMPLE.COM  ',
          password: 'Password123',
          userAgent: 'Unknown',
          ipAddress: 'Unknown',
        }),
      ),
    ).rejects.toThrow(RpcException);

    expect(userQueryRepository.findByEmail).toHaveBeenCalledWith(
      'test@example.com',
    );
  });

  it('should reject when user does not exist', async () => {
    userQueryRepository.findByEmail.mockResolvedValue(null);

    await expect(
      handler.execute(
        new LoginCommand({
          email: 'unknown@example.com',
          password: 'Password123',
          userAgent: 'Unknown',
          ipAddress: 'Unknown',
        }),
      ),
    ).rejects.toThrow(RpcException);

    expect(passwordHashService.verify).not.toHaveBeenCalled();
    expect(sessionRepository.createDevice).not.toHaveBeenCalled();
  });

  it('should reject a user without a password hash', async () => {
    userQueryRepository.findByEmail.mockResolvedValue({
      ...user,
      passwordHash: null,
    });

    await expect(
      handler.execute(
        new LoginCommand({
          email: user.email,
          password: 'Password123',
          userAgent: 'Unknown',
          ipAddress: 'Unknown',
        }),
      ),
    ).rejects.toThrow(RpcException);

    expect(passwordHashService.verify).not.toHaveBeenCalled();
    expect(sessionRepository.createDevice).not.toHaveBeenCalled();
  });

  it('should reject an incorrect password', async () => {
    userQueryRepository.findByEmail.mockResolvedValue(user);
    passwordHashService.verify.mockResolvedValue(false);

    await expect(
      handler.execute(
        new LoginCommand({
          email: user.email,
          password: 'WrongPassword',
          userAgent: 'Unknown',
          ipAddress: 'Unknown',
        }),
      ),
    ).rejects.toThrow(RpcException);

    expect(sessionRepository.createDevice).not.toHaveBeenCalled();
  });

  it('should reject a user whose email is not verified', async () => {
    userQueryRepository.findByEmail.mockResolvedValue({
      ...user,
      isEmailVerified: false,
    });

    await expect(
      handler.execute(
        new LoginCommand({
          email: user.email,
          password: 'Password123',
          userAgent: 'Unknown',
          ipAddress: 'Unknown',
        }),
      ),
    ).rejects.toThrow(RpcException);

    expect(sessionRepository.createDevice).not.toHaveBeenCalled();
  });

  it('should use fallback device information when values are missing', async () => {
    userQueryRepository.findByEmail.mockResolvedValue(user);
    sessionRepository.createDevice.mockResolvedValue(device);

    await handler.execute(
      new LoginCommand({
        email: user.email,
        password: 'Password123',
        userAgent: undefined,
        ipAddress: undefined,
      }),
    );

    expect(sessionRepository.createDevice).toHaveBeenCalledWith({
      userId: user.id,
      name: 'Unknown device',
      userAgent: 'Unknown',
      ipAddress: 'Unknown',
    });
  });

  it('should hash refresh token before saving it', async () => {
    userQueryRepository.findByEmail.mockResolvedValue(user);
    sessionRepository.createDevice.mockResolvedValue(device);

    await handler.execute(
      new LoginCommand({
        email: user.email,
        password: 'Password123',
        userAgent: 'Unknown',
        ipAddress: 'Unknown',
      }),
    );

    expect(tokenHashService.hash).toHaveBeenCalledWith(refreshToken);

    expect(sessionRepository.createRefreshToken).toHaveBeenCalledWith(
      expect.objectContaining({
        tokenHash: refreshTokenHash,
      }),
    );
  });
});
