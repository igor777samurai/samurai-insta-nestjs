import {
  PrismaSessionQueryRepository
} from '../../../infrastructure/persistence/query-repositories/prisma-session.query-repository';

jest.mock('../../../infrastructure/prisma-auth.repository', () => ({
  PrismaAuthRepository: class PrismaAuthRepository {},
}));

import { VerifyActiveSessionHandler, VerifyActiveSessionQuery } from './verify-active-session.handler';

describe('VerifyActiveSessionHandler', () => {
  let handler: VerifyActiveSessionHandler;

  let authRepository: {
    findActiveDeviceSession: jest.Mock;
  };

  beforeEach(() => {
    authRepository = {
      findActiveDeviceSession: jest.fn().mockResolvedValue({
        id: 10,
        userId: 1,
      }),
    };

    handler = new VerifyActiveSessionHandler(
      authRepository as unknown as PrismaSessionQueryRepository,
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should return true when active session exists', async () => {
    const result = await handler.execute(
      new VerifyActiveSessionQuery(10, 1),
    );

    expect(result).toBe(true);
  });

  it('should return false when active session does not exist', async () => {
    authRepository.findActiveDeviceSession.mockResolvedValue(null);

    const result = await handler.execute(
      new VerifyActiveSessionQuery(10, 1),
    );

    expect(result).toBe(false);
  });

  it('should call repository with correct sessionId and userId', async () => {
    await handler.execute(new VerifyActiveSessionQuery(10, 1));

    expect(authRepository.findActiveDeviceSession).toHaveBeenCalledWith(
      1,
      10,
    );
  });


  it('should propagate repository errors', async () => {
    authRepository.findActiveDeviceSession.mockRejectedValue(
      new Error('Database error'),
    );

    await expect(
      handler.execute(new VerifyActiveSessionQuery(10, 1)),
    ).rejects.toThrow('Database error');
  });
});