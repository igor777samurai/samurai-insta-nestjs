import {
  PrismaUserQueryRepository
} from '../../../infrastructure/persistence/query-repositories/prisma-user.query-repository';

jest.mock('../../../infrastructure/prisma-auth.repository', () => ({
  PrismaAuthRepository: class PrismaAuthRepository {},
}));

import { RpcException } from '@nestjs/microservices';
import { GetMeHandler, GetMeQuery } from './get-me.handler';

describe('GetMeHandler', () => {
  let handler: GetMeHandler;

  let authRepository: {
    findById: jest.Mock;
  };

  const user = {
    id: 1,
    username: 'testuser',
    name: 'Test User',
    email: 'test@example.com',
    avatarUrl: null,
    createdAt: new Date('2026-01-01T10:00:00.000Z'),
    passwordHash: 'secret-hash',
    isEmailVerified: true,
  };

  beforeEach(() => {
    authRepository = {
      findById: jest.fn().mockResolvedValue(user),
    };

    handler = new GetMeHandler(
      authRepository as unknown as PrismaUserQueryRepository,
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should return user profile', async () => {
    const result = await handler.execute(new GetMeQuery(user.id));

    expect(result).toEqual({
      id: user.id,
      username: user.username,
      name: user.name,
      email: user.email,
      avatarUrl: user.avatarUrl,
      isEmailVerified: user.isEmailVerified,
      createdAt: user.createdAt,
    });
  });

  it('should throw RpcException when user is not found', async () => {
    authRepository.findById.mockResolvedValue(null);

    await expect(
      handler.execute(new GetMeQuery(user.id)),
    ).rejects.toThrow(RpcException);
  });

  it('should call repository with correct userId', async () => {
    await handler.execute(new GetMeQuery(123));

    expect(authRepository.findById).toHaveBeenCalledWith(123);
  });

  it('should not expose internal user fields', async () => {
    const result = await handler.execute(new GetMeQuery(user.id));

    expect(result).not.toHaveProperty('passwordHash');
    expect(result).not.toHaveProperty('password');
  });

  it('should propagate repository errors', async () => {
    authRepository.findById.mockRejectedValue(
      new Error('Database error'),
    );

    await expect(
      handler.execute(new GetMeQuery(user.id)),
    ).rejects.toThrow('Database error');
  });
});
