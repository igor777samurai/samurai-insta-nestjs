import {
  RevokeOtherDeviceSessionsCommand,
  RevokeOtherDeviceSessionsHandler,
} from './revoke-other-device-sessions.handler';

import type { PrismaSessionRepository } from '../../../infrastructure/persistence/repositories/prisma-session.repository';

describe('RevokeOtherDeviceSessionsHandler', () => {
  let handler: RevokeOtherDeviceSessionsHandler;

  let sessionRepository: {
    revokeOtherDeviceSessions: jest.Mock;
  };

  beforeEach(() => {
    sessionRepository = {
      revokeOtherDeviceSessions: jest.fn().mockResolvedValue({
        count: 2,
      }),
    };

    handler = new RevokeOtherDeviceSessionsHandler(
      sessionRepository as unknown as PrismaSessionRepository,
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

    expect(
      sessionRepository.revokeOtherDeviceSessions,
    ).toHaveBeenCalledWith(userId, currentDeviceId);
  });

  it('should return repository result', async () => {
    const repositoryResult = { count: 2 };

    sessionRepository.revokeOtherDeviceSessions.mockResolvedValue(
      repositoryResult,
    );

    const result = await handler.execute(
      new RevokeOtherDeviceSessionsCommand(1, 10),
    );

    expect(result).toBe(repositoryResult);
  });

  it('should propagate repository errors', async () => {
    sessionRepository.revokeOtherDeviceSessions.mockRejectedValue(
      new Error('Database error'),
    );

    await expect(
      handler.execute(
        new RevokeOtherDeviceSessionsCommand(1, 10),
      ),
    ).rejects.toThrow('Database error');
  });
});