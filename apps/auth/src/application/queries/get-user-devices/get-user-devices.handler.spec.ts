jest.mock('../../../infrastructure/prisma-auth.repository', () => ({
  PrismaAuthRepository: class PrismaAuthRepository {},
}));

import { PrismaSessionQueryRepository } from '../../../infrastructure/persistence/query-repositories/prisma-session.query-repository';
import {
  GetUserDevicesHandler,
  GetUserDevicesQuery,
} from './get-user-devices.handler';

describe('GetUserDevicesHandler', () => {
  let handler: GetUserDevicesHandler;

  let authRepository: {
    findDevicesByUserId: jest.Mock;
  };

  beforeEach(() => {
    authRepository = {
      findDevicesByUserId: jest.fn().mockResolvedValue([
        {
          id: 10,
          name: 'Chrome',
          userAgent: 'Chrome',
          ipAddress: '127.0.0.1',
        },
        {
          id: 11,
          name: 'Firefox',
          userAgent: 'Firefox',
          ipAddress: '127.0.0.2',
        },
      ]),
    };

    handler = new GetUserDevicesHandler(
      authRepository as unknown as PrismaSessionQueryRepository,
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should return user devices', async () => {
    const result = await handler.execute(new GetUserDevicesQuery(1));

    expect(result).toHaveLength(2);
    expect(result[0].name).toBe('Chrome');
    expect(result[1].name).toBe('Firefox');
  });

  it('should call repository with correct userId', async () => {
    await handler.execute(new GetUserDevicesQuery(123));

    expect(authRepository.findDevicesByUserId).toHaveBeenCalledWith(123);
  });

  it('should return an empty array when user has no devices', async () => {
    authRepository.findDevicesByUserId.mockResolvedValue([]);

    const result = await handler.execute(new GetUserDevicesQuery(1));

    expect(result).toEqual([]);
  });

  it('should propagate repository errors', async () => {
    authRepository.findDevicesByUserId.mockRejectedValue(
      new Error('Database error'),
    );

    await expect(handler.execute(new GetUserDevicesQuery(1))).rejects.toThrow(
      'Database error',
    );
  });
});
