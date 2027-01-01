import { PrismaEmailVerificationQueryRepository } from '../../../infrastructure/persistence/query-repositories/prisma-email-verification.query-repository';

jest.mock(
  '../../../infrastructure/persistence/query-repositories/prisma-email-verification.query-repository',
  () => ({
    PrismaEmailVerificationQueryRepository: class PrismaEmailVerificationQueryRepository {},
  }),
);

jest.mock(
  '../../../infrastructure/persistence/repositories/prisma-email-verification.repository',
  () => ({
    PrismaEmailVerificationRepository: class PrismaEmailVerificationRepository {},
  }),
);

jest.mock(
  '../../../infrastructure/persistence/repositories/prisma-user.repository',
  () => ({
    PrismaUserRepository: class PrismaUserRepository {},
  }),
);

import { RpcException } from '@nestjs/microservices';
import { VerifyEmailCommand, VerifyEmailHandler } from './verify-email.handler';
import { TokenHashService } from '../../../infrastructure/security/token-hash.service';
import { PrismaEmailVerificationRepository } from '../../../infrastructure/persistence/repositories/prisma-email-verification.repository';
import { PrismaUserRepository } from '../../../infrastructure/persistence/repositories/prisma-user.repository';

describe('VerifyEmailHandler', () => {
  let handler: VerifyEmailHandler;

  let emailVerificationQueryRepository: {
    findEmailVerificationTokenByHash: jest.Mock;
  };

  let emailVerificationRepository: {
    markEmailVerificationTokenAsUsed: jest.Mock;
  };

  let userRepository: {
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
    emailVerificationQueryRepository = {
      findEmailVerificationTokenByHash: jest.fn(),
    };

    emailVerificationRepository = {
      markEmailVerificationTokenAsUsed: jest.fn(),
    };

    userRepository = {
      verifyUserEmail: jest.fn(),
    };

    tokenHashService = {
      hash: jest.fn().mockReturnValue(tokenHash),
    };

    handler = new VerifyEmailHandler(
      emailVerificationRepository as unknown as PrismaEmailVerificationRepository,
      emailVerificationQueryRepository as unknown as PrismaEmailVerificationQueryRepository,
      userRepository as unknown as PrismaUserRepository,
      tokenHashService as unknown as TokenHashService,
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should verify user email with a valid token', async () => {
    emailVerificationQueryRepository.findEmailVerificationTokenByHash.mockResolvedValue(
      {
        userId: 1,
        usedAt: null,
        expiresAt: new Date(Date.now() + 60_000),
      },
    );

    emailVerificationRepository.markEmailVerificationTokenAsUsed.mockResolvedValue(
      {},
    );
    userRepository.verifyUserEmail.mockResolvedValue(user);

    await expect(
      handler.execute(new VerifyEmailCommand(token)),
    ).resolves.toEqual({
      id: user.id,
      username: user.name,
      email: user.email,
      isEmailVerified: true,
    });

    expect(tokenHashService.hash).toHaveBeenCalledWith(token);
    expect(
      emailVerificationQueryRepository.findEmailVerificationTokenByHash,
    ).toHaveBeenCalledWith(tokenHash);

    expect(
      emailVerificationRepository.markEmailVerificationTokenAsUsed,
    ).toHaveBeenCalledWith(tokenHash);

    expect(userRepository.verifyUserEmail).toHaveBeenCalledWith(1);
  });

  it('should reject a token that does not exist', async () => {
    emailVerificationQueryRepository.findEmailVerificationTokenByHash.mockResolvedValue(
      null,
    );

    await expect(
      handler.execute(new VerifyEmailCommand(token)),
    ).rejects.toThrow(RpcException);

    expect(
      emailVerificationRepository.markEmailVerificationTokenAsUsed,
    ).not.toHaveBeenCalled();

    expect(userRepository.verifyUserEmail).not.toHaveBeenCalled();
  });

  it('should reject an already used token', async () => {
    emailVerificationQueryRepository.findEmailVerificationTokenByHash.mockResolvedValue(
      {
        userId: 1,
        usedAt: new Date(),
        expiresAt: new Date(Date.now() + 60_000),
      },
    );

    await expect(
      handler.execute(new VerifyEmailCommand(token)),
    ).rejects.toThrow(RpcException);

    expect(
      emailVerificationRepository.markEmailVerificationTokenAsUsed,
    ).not.toHaveBeenCalled();

    expect(userRepository.verifyUserEmail).not.toHaveBeenCalled();
  });

  it('should reject an expired token', async () => {
    emailVerificationQueryRepository.findEmailVerificationTokenByHash.mockResolvedValue(
      {
        userId: 1,
        usedAt: null,
        expiresAt: new Date(Date.now() - 60_000),
      },
    );

    await expect(
      handler.execute(new VerifyEmailCommand(token)),
    ).rejects.toThrow(RpcException);

    expect(
      emailVerificationRepository.markEmailVerificationTokenAsUsed,
    ).not.toHaveBeenCalled();

    expect(userRepository.verifyUserEmail).not.toHaveBeenCalled();
  });

  it('should mark token as used before verifying user email', async () => {
    const callOrder: string[] = [];

    emailVerificationQueryRepository.findEmailVerificationTokenByHash.mockResolvedValue(
      {
        userId: 1,
        usedAt: null,
        expiresAt: new Date(Date.now() + 60_000),
      },
    );

    emailVerificationRepository.markEmailVerificationTokenAsUsed.mockImplementation(
      async () => {
        callOrder.push('markUsed');
      },
    );

    userRepository.verifyUserEmail.mockImplementation(async () => {
      callOrder.push('verifyEmail');
      return user;
    });

    await handler.execute(new VerifyEmailCommand(token));

    expect(callOrder).toEqual(['markUsed', 'verifyEmail']);
  });
});
