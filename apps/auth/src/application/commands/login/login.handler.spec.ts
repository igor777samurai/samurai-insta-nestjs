
jest.mock('../../../infrastructure/prisma-auth.repository', () => ({
  PrismaAuthRepository: class PrismaAuthRepository {},
}));

import { RpcException } from '@nestjs/microservices';
import { LoginHandler } from './login.handler';
import { LoginCommand } from './login.command';
import { PrismaAuthRepository } from '../../../infrastructure/prisma-auth.repository';
import { JwtTokenService } from '../../../infrastructure/security/jwt-token.service';
import { TokenHashService } from '../../../infrastructure/security/token-hash.service';
import { PasswordHashService } from '../../../infrastructure/security/password-hash.service';

describe('LoginHandler', () => {
  let handler: LoginHandler;

  let authRepository: {
    findByEmail: jest.Mock;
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
    authRepository = {
      findByEmail: jest.fn(),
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
      authRepository as unknown as PrismaAuthRepository,
      jwtTokenService as unknown as JwtTokenService,
      tokenHashService as unknown as TokenHashService,
      passwordHashService as unknown as PasswordHashService,
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should login successfully with valid credentials', async () => {
    authRepository.findByEmail.mockResolvedValue(user);
    authRepository.createDevice.mockResolvedValue(device);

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

    expect(authRepository.createDevice).toHaveBeenCalledWith({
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

    expect(authRepository.createRefreshToken).toHaveBeenCalledWith(
      expect.objectContaining({
        tokenHash: refreshTokenHash,
        userId: user.id,
        deviceId: device.id,
        expiresAt: expect.any(Date),
      }),
    );
  });

  it('should normalize email before searching for user', async () => {
    authRepository.findByEmail.mockResolvedValue(null);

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

    expect(authRepository.findByEmail).toHaveBeenCalledWith(
      'test@example.com',
    );
  });

  it('should reject when user does not exist', async () => {
    authRepository.findByEmail.mockResolvedValue(null);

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
    expect(authRepository.createDevice).not.toHaveBeenCalled();
  });

  it('should reject a user without a password hash', async () => {
    authRepository.findByEmail.mockResolvedValue({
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
    expect(authRepository.createDevice).not.toHaveBeenCalled();
  });

  it('should reject an incorrect password', async () => {
    authRepository.findByEmail.mockResolvedValue(user);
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

    expect(authRepository.createDevice).not.toHaveBeenCalled();
  });

  it('should reject a user whose email is not verified', async () => {
    authRepository.findByEmail.mockResolvedValue({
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

    expect(authRepository.createDevice).not.toHaveBeenCalled();
  });

  it('should use fallback device information when values are missing', async () => {
    authRepository.findByEmail.mockResolvedValue(user);
    authRepository.createDevice.mockResolvedValue(device);

    await handler.execute(
      new LoginCommand({
        email: user.email,
        password: 'Password123',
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

  it('should hash refresh token before saving it', async () => {
    authRepository.findByEmail.mockResolvedValue(user);
    authRepository.createDevice.mockResolvedValue(device);

    await handler.execute(
      new LoginCommand({
        email: user.email,
        password: 'Password123',
        userAgent: 'Unknown',
        ipAddress: 'Unknown',
      }),
    );

    expect(tokenHashService.hash).toHaveBeenCalledWith(refreshToken);

    expect(authRepository.createRefreshToken).toHaveBeenCalledWith(
      expect.objectContaining({
        tokenHash: refreshTokenHash,
      }),
    );
  });
});