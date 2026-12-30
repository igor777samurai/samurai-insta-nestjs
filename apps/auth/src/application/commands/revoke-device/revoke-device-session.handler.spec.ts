import {
  RevokeDeviceSessionCommand,
  RevokeDeviceSessionHandler,
} from './revoke-device-session.handler';

import type { PrismaSessionRepository } from '../../../infrastructure/persistence/repositories/prisma-session.repository';

describe('RevokeDeviceSessionHandler', () => {
  let handler: RevokeDeviceSessionHandler;

  let sessionRepository: {
    revokeDeviceSession: jest.Mock;
  };

  beforeEach(() => {
    sessionRepository = {
      revokeDeviceSession: jest.fn().mockResolvedValue({
        success: true,
      }),
    };

    handler = new RevokeDeviceSessionHandler(
      sessionRepository as unknown as PrismaSessionRepository,
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should revoke device session with correct deviceId and userId', async () => {
    const deviceId = 10;
    const userId = 1;

    await handler.execute(
      new RevokeDeviceSessionCommand(deviceId, userId),
    );

    expect(
      sessionRepository.revokeDeviceSession,
    ).toHaveBeenCalledWith(deviceId, userId);
  });

  it('should return repository result', async () => {
    const repositoryResult = { success: true };

    sessionRepository.revokeDeviceSession.mockResolvedValue(
      repositoryResult,
    );

    const result = await handler.execute(
      new RevokeDeviceSessionCommand(10, 1),
    );

    expect(result).toBe(repositoryResult);
  });

  it('should propagate repository errors', async () => {
    sessionRepository.revokeDeviceSession.mockRejectedValue(
      new Error('Database error'),
    );

    await expect(
      handler.execute(
        new RevokeDeviceSessionCommand(10, 1),
      ),
    ).rejects.toThrow('Database error');
  });
});