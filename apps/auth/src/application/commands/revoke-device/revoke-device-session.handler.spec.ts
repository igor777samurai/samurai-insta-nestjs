
jest.mock('../../../infrastructure/prisma-auth.repository', () => ({
  PrismaAuthRepository: class PrismaAuthRepository {},
}));

import { RevokeDeviceSessionHandler } from './revoke-device-session.handler';
import { RevokeDeviceSessionCommand } from './revoke-device-session.command';
import { PrismaAuthRepository } from '../../../infrastructure/prisma-auth.repository';

describe('RevokeDeviceSessionHandler', () => {
  let handler: RevokeDeviceSessionHandler;

  let authRepository: {
    revokeDeviceSession: jest.Mock;
  };

  beforeEach(() => {
    authRepository = {
      revokeDeviceSession: jest.fn().mockResolvedValue({
        success: true,
      }),
    };

    handler = new RevokeDeviceSessionHandler(
      authRepository as unknown as PrismaAuthRepository,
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

    expect(authRepository.revokeDeviceSession).toHaveBeenCalledWith(
      deviceId,
      userId,
    );
  });

  it('should return repository result', async () => {
    const repositoryResult = { success: true };
    authRepository.revokeDeviceSession.mockResolvedValue(repositoryResult);

    const result = await handler.execute(
      new RevokeDeviceSessionCommand(10, 1),
    );

    expect(result).toBe(repositoryResult);
  });

  it('should propagate repository errors', async () => {
    authRepository.revokeDeviceSession.mockRejectedValue(
      new Error('Database error'),
    );

    await expect(
      handler.execute(new RevokeDeviceSessionCommand(10, 1)),
    ).rejects.toThrow('Database error');
  });
});
