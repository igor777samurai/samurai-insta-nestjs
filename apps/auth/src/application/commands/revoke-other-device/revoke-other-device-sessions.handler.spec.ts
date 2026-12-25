
jest.mock('../../../infrastructure/prisma-auth.repository', () => ({
  PrismaAuthRepository: class PrismaAuthRepository {},
}));

import { RevokeOtherDeviceSessionsHandler } from './revoke-other-device-sessions.handler';
import { RevokeOtherDeviceSessionsCommand } from './revoke-other-device-sessions.command';
import { PrismaAuthRepository } from '../../../infrastructure/prisma-auth.repository';

describe('RevokeOtherDeviceSessionsHandler', () => {
  let handler: RevokeOtherDeviceSessionsHandler;

  let authRepository: {
    revokeOtherDeviceSessions: jest.Mock;
  };

  beforeEach(() => {
    authRepository = {
      revokeOtherDeviceSessions: jest.fn().mockResolvedValue({
        count: 2,
      }),
    };

    handler = new RevokeOtherDeviceSessionsHandler(
      authRepository as unknown as PrismaAuthRepository,
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should revoke other device sessions with correct arguments', async () => {
    const userId = 1;
    const currentDeviceId = 10;

    await handler.execute(
      new RevokeOtherDeviceSessionsCommand(userId, currentDeviceId),
    );

    expect(authRepository.revokeOtherDeviceSessions).toHaveBeenCalledWith(
      userId,
      currentDeviceId,
    );
  });

  it('should return repository result', async () => {
    const repositoryResult = { count: 2 };

    authRepository.revokeOtherDeviceSessions.mockResolvedValue(
      repositoryResult,
    );

    const result = await handler.execute(
      new RevokeOtherDeviceSessionsCommand(1, 10),
    );

    expect(result).toBe(repositoryResult);
  });

  it('should propagate repository errors', async () => {
    authRepository.revokeOtherDeviceSessions.mockRejectedValue(
      new Error('Database error'),
    );

    await expect(
      handler.execute(
        new RevokeOtherDeviceSessionsCommand(1, 10),
      ),
    ).rejects.toThrow('Database error');
  });
});
