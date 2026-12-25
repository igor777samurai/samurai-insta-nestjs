jest.mock('../../../infrastructure/prisma-auth.repository', () => ({
  PrismaAuthRepository: class PrismaAuthRepository {},
}));

import { RpcException } from '@nestjs/microservices';
import { VerifyEmailHandler } from './verify-email.handler';
import { VerifyEmailCommand } from './verify-email.command';
import { PrismaAuthRepository } from '../../../infrastructure/prisma-auth.repository';
import { TokenHashService } from '../../../infrastructure/security/token-hash.service';

describe('VerifyEmailHandler', () => {
  let handler: VerifyEmailHandler;

  let authRepository: {
    findEmailVerificationTokenByHash: jest.Mock;
    markEmailVerificationTokenAsUsed: jest.Mock;
    verifyUserEmail: jest.Mock;
  };

  let tokenHashService: {
    hash: jest.Mock;
  };

  const token = 'test-verification-token';
  const tokenHash = 'hashed-verification-token';

  const user = {
    id: 1,
    name: 'testuser',
    email: 'test@example.com',
    isEmailVerified: true,
  };

  beforeEach(() => {
    authRepository = {
      findEmailVerificationTokenByHash: jest.fn(),
      markEmailVerificationTokenAsUsed: jest.fn(),
      verifyUserEmail: jest.fn(),
    };

    tokenHashService = {
      hash: jest.fn().mockReturnValue(tokenHash),
    };

    handler = new VerifyEmailHandler(
      authRepository as unknown as PrismaAuthRepository,
      tokenHashService as unknown as TokenHashService,
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should verify user email with a valid token', async () => {
    authRepository.findEmailVerificationTokenByHash.mockResolvedValue({
      userId: 1,
      usedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
    });

    authRepository.markEmailVerificationTokenAsUsed.mockResolvedValue({});
    authRepository.verifyUserEmail.mockResolvedValue(user);

    await expect(
      handler.execute(new VerifyEmailCommand(token)),
    ).resolves.toEqual({
      id: user.id,
      username: user.name,
      email: user.email,
      isEmailVerified: true,
    });

    expect(tokenHashService.hash).toHaveBeenCalledWith(token);
    expect(authRepository.findEmailVerificationTokenByHash)
      .toHaveBeenCalledWith(tokenHash);

    expect(authRepository.markEmailVerificationTokenAsUsed)
      .toHaveBeenCalledWith(tokenHash);

    expect(authRepository.verifyUserEmail).toHaveBeenCalledWith(1);
  });

  it('should reject a token that does not exist', async () => {
    authRepository.findEmailVerificationTokenByHash.mockResolvedValue(null);

    await expect(
      handler.execute(new VerifyEmailCommand(token)),
    ).rejects.toThrow(RpcException);

    expect(authRepository.markEmailVerificationTokenAsUsed)
      .not.toHaveBeenCalled();

    expect(authRepository.verifyUserEmail).not.toHaveBeenCalled();
  });

  it('should reject an already used token', async () => {
    authRepository.findEmailVerificationTokenByHash.mockResolvedValue({
      userId: 1,
      usedAt: new Date(),
      expiresAt: new Date(Date.now() + 60_000),
    });

    await expect(
      handler.execute(new VerifyEmailCommand(token)),
    ).rejects.toThrow(RpcException);

    expect(authRepository.markEmailVerificationTokenAsUsed)
      .not.toHaveBeenCalled();

    expect(authRepository.verifyUserEmail).not.toHaveBeenCalled();
  });

  it('should reject an expired token', async () => {
    authRepository.findEmailVerificationTokenByHash.mockResolvedValue({
      userId: 1,
      usedAt: null,
      expiresAt: new Date(Date.now() - 60_000),
    });

    await expect(
      handler.execute(new VerifyEmailCommand(token)),
    ).rejects.toThrow(RpcException);

    expect(authRepository.markEmailVerificationTokenAsUsed)
      .not.toHaveBeenCalled();

    expect(authRepository.verifyUserEmail).not.toHaveBeenCalled();
  });

  it('should mark token as used before verifying user email', async () => {
    const callOrder: string[] = [];

    authRepository.findEmailVerificationTokenByHash.mockResolvedValue({
      userId: 1,
      usedAt: null,
      expiresAt: new Date(Date.now() + 60_000),
    });

    authRepository.markEmailVerificationTokenAsUsed.mockImplementation(
      async () => {
        callOrder.push('markUsed');
      },
    );

    authRepository.verifyUserEmail.mockImplementation(async () => {
      callOrder.push('verifyEmail');
      return user;
    });

    await handler.execute(new VerifyEmailCommand(token));

    expect(callOrder).toEqual(['markUsed', 'verifyEmail']);
  });
});