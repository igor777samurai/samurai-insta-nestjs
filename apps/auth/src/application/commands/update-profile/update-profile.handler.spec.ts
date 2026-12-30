import { RpcException } from '@nestjs/microservices';
import {
    UpdateProfileCommand,
    UpdateProfileHandler,
} from './update-profile.handler';

import type { PrismaUserQueryRepository } from '../../../infrastructure/persistence/query-repositories/prisma-user.query-repository';
import type { PrismaLocationQueryRepository } from '../../../infrastructure/persistence/query-repositories/prisma-location.query-repository';
import type { PrismaUserRepository } from '../../../infrastructure/persistence/repositories/prisma-user.repository';

describe('UpdateProfileHandler', () => {
    const mockUserQueryRepository = {
        findById: jest.fn(),
        findByUsername: jest.fn(),
    };

    const mockLocationQueryRepository = {
        findCountryById: jest.fn(),
        findCityById: jest.fn(),
    };

    const mockUserRepository = {
        updateProfile: jest.fn(),
    };

    let handler: UpdateProfileHandler;

    const basePayload = {
        userId: 1,
        username: 'vlad_dev17',
        firstName: 'Vladislav',
        lastName: 'Lapusta',
        dateOfBirth: '2000-05-20',
        countryId: 1,
        cityId: 2,
        aboutMe: 'Backend developer',
    };

    beforeEach(() => {
        jest.clearAllMocks();

        // Фиксируем текущую дату, чтобы проверка возраста 13+ работала стабильно.
        jest.useFakeTimers().setSystemTime(
          new Date('2026-12-24T12:00:00.000Z'),
        );

        handler = new UpdateProfileHandler(
          mockUserRepository as unknown as PrismaUserRepository,
          mockUserQueryRepository as unknown as PrismaUserQueryRepository,
          mockLocationQueryRepository as unknown as PrismaLocationQueryRepository,
        );

        mockUserQueryRepository.findById.mockResolvedValue({ id: 1 });
        mockUserQueryRepository.findByUsername.mockResolvedValue(null);

        mockLocationQueryRepository.findCountryById.mockResolvedValue({
            id: 1,
            name: 'Belarus',
            code: 'BY',
        });

        mockLocationQueryRepository.findCityById.mockResolvedValue({
            id: 2,
            name: 'Gomel',
            countryId: 1,
        });

        mockUserRepository.updateProfile.mockResolvedValue({
            id: 1,
            username: 'vlad_dev17',
            firstName: 'Vladislav',
            lastName: 'Lapusta',
            dateOfBirth: new Date('2000-05-20T00:00:00.000Z'),
            country: { id: 1, name: 'Belarus' },
            city: { id: 2, name: 'Gomel' },
            bio: 'Backend developer',
            avatarUrl: null,
        });
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    it('should update profile successfully and allow keeping own username', async () => {
        mockUserQueryRepository.findByUsername.mockResolvedValue({ id: 1 });

        const result = await handler.execute(
          new UpdateProfileCommand(basePayload),
        );

        expect(mockUserRepository.updateProfile).toHaveBeenCalledWith(1, {
            username: 'vlad_dev17',
            firstName: 'Vladislav',
            lastName: 'Lapusta',
            name: 'Vladislav Lapusta',
            dateOfBirth: new Date('2000-05-20T00:00:00.000Z'),
            countryId: 1,
            cityId: 2,
            bio: 'Backend developer',
        });

        expect(result.dateOfBirth).toBe('2000-05-20');
    });

    it('should allow user turning 13 today', async () => {
        await expect(
          handler.execute(
            new UpdateProfileCommand({
                ...basePayload,
                dateOfBirth: '2013-12-24',
            }),
          ),
        ).resolves.toBeDefined();
    });

    it('should reject user under 13 (turning 13 tomorrow)', async () => {
        const error = await handler
          .execute(
            new UpdateProfileCommand({
                ...basePayload,
                dateOfBirth: '2013-12-25',
            }),
          )
          .catch((err: unknown) => err);

        expect(error).toBeInstanceOf(RpcException);
        expect((error as RpcException).getError()).toEqual({
            statusCode: 400,
            message: 'A user under 13 cannot create a profile',
        });

        expect(mockUserRepository.updateProfile).not.toHaveBeenCalled();
    });

    it('should reject invalid calendar date like 2001-02-29', async () => {
        const error = await handler
          .execute(
            new UpdateProfileCommand({
                ...basePayload,
                dateOfBirth: '2001-02-29',
            }),
          )
          .catch((err: unknown) => err);

        expect(error).toBeInstanceOf(RpcException);
        expect((error as RpcException).getError()).toEqual({
            statusCode: 400,
            message: 'Invalid date of birth',
        });
    });

    it('should throw 409 when username is taken by another user', async () => {
        mockUserQueryRepository.findByUsername.mockResolvedValue({ id: 99 });

        const error = await handler
          .execute(new UpdateProfileCommand(basePayload))
          .catch((err: unknown) => err);

        expect(error).toBeInstanceOf(RpcException);
        expect((error as RpcException).getError()).toEqual({
            statusCode: 409,
            message: 'Username is already taken',
        });
    });

    it('should throw 400 when cityId is provided without countryId', async () => {
        const error = await handler
          .execute(
            new UpdateProfileCommand({
                ...basePayload,
                countryId: null,
                cityId: 2,
            }),
          )
          .catch((err: unknown) => err);

        expect(error).toBeInstanceOf(RpcException);
        expect((error as RpcException).getError()).toEqual({
            statusCode: 400,
            message: 'Country must be selected when city is provided',
        });
    });

    it('should throw 400 when city does not belong to selected country', async () => {
        mockLocationQueryRepository.findCityById.mockResolvedValue({
            id: 10,
            name: 'Warsaw',
            countryId: 4,
        });

        const error = await handler
          .execute(
            new UpdateProfileCommand({
                ...basePayload,
                countryId: 1,
                cityId: 10,
            }),
          )
          .catch((err: unknown) => err);

        expect(error).toBeInstanceOf(RpcException);
        expect((error as RpcException).getError()).toEqual({
            statusCode: 400,
            message: 'Selected city does not belong to the selected country',
        });
    });

    it('should throw 404 when user does not exist', async () => {
        mockUserQueryRepository.findById.mockResolvedValue(null);

        const error = await handler
          .execute(new UpdateProfileCommand(basePayload))
          .catch((err: unknown) => err);

        expect(error).toBeInstanceOf(RpcException);
        expect((error as RpcException).getError()).toEqual({
            statusCode: 404,
            message: 'User not found',
        });
    });
});