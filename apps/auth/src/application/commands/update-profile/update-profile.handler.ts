import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { RpcException } from '@nestjs/microservices';
import { PrismaUserRepository } from '../../../infrastructure/persistence/repositories/prisma-user.repository';
import {
    PrismaUserQueryRepository
} from '../../../infrastructure/persistence/query-repositories/prisma-user.query-repository';
import {
    PrismaLocationQueryRepository
} from '../../../infrastructure/persistence/query-repositories/prisma-location.query-repository';

export interface UpdateProfilePayload {
    userId: number;
    username: string;
    firstName: string;
    lastName: string;
    dateOfBirth?: string | null;
    countryId?: number | null;
    cityId?: number | null;
    aboutMe?: string | null;
}

export class UpdateProfileCommand {
    constructor(public readonly data: UpdateProfilePayload) {}
}

@CommandHandler(UpdateProfileCommand)
export class UpdateProfileHandler
    implements ICommandHandler<UpdateProfileCommand>
{
    constructor(private readonly userRepository: PrismaUserRepository,
                private readonly userQueryRepository: PrismaUserQueryRepository,
                private readonly locationQueryRepository: PrismaLocationQueryRepository,) {}

    async execute(command: UpdateProfileCommand) {
        const {
            userId,
            username,
            firstName,
            lastName,
            dateOfBirth,
            countryId,
            cityId,
            aboutMe,
        } = command.data;

        const existingUser = await this.userQueryRepository.findById(userId);
        if (!existingUser) {
            throw new RpcException({
                statusCode: 404,
                message: 'User not found',
            });
        }

        const normalizedUsername = username.trim();
        const normalizedFirstName = firstName.trim();
        const normalizedLastName = lastName.trim();

        // Проверка уникальности username (разрешаем оставить свой же текущий username)
        const userWithSameUsername =
            await this.userQueryRepository.findByUsername(normalizedUsername);
        if (userWithSameUsername && userWithSameUsername.id !== userId) {
            throw new RpcException({
                statusCode: 409,
                message: 'Username is already taken',
            });
        }

        // Проверка даты рождения и возраста >= 13 лет
        const parsedDateOfBirth = dateOfBirth
            ? this.parseAndValidateDateOfBirth(dateOfBirth)
            : null;

        // Проверка страны и города
        const normalizedCountryId = countryId ?? null;
        const normalizedCityId = cityId ?? null;

        if (normalizedCityId !== null && normalizedCountryId === null) {
            throw new RpcException({
                statusCode: 400,
                message: 'Country must be selected when city is provided',
            });
        }

        if (normalizedCountryId !== null) {
            const country =
                await this.locationQueryRepository.findCountryById(normalizedCountryId);
            if (!country) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Country not found',
                });
            }
        }

        if (normalizedCityId !== null) {
            const city = await this.locationQueryRepository.findCityById(normalizedCityId);
            if (!city) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'City not found',
                });
            }

            if (city.countryId !== normalizedCountryId) {
                throw new RpcException({
                    statusCode: 400,
                    message: 'Selected city does not belong to the selected country',
                });
            }
        }

        try {
            const updated = await this.userRepository.updateProfile(userId, {
                username: normalizedUsername,
                firstName: normalizedFirstName,
                lastName: normalizedLastName,
                name: `${normalizedFirstName} ${normalizedLastName}`,
                dateOfBirth: parsedDateOfBirth,
                countryId: normalizedCountryId,
                cityId: normalizedCityId,
                bio: aboutMe !== undefined && aboutMe !== null ? aboutMe : null,
            });

            return {
                id: updated.id,
                username: updated.username,
                firstName: updated.firstName,
                lastName: updated.lastName,
                dateOfBirth: updated.dateOfBirth
                    ? updated.dateOfBirth.toISOString().slice(0, 10)
                    : null,
                country: updated.country,
                city: updated.city,
                aboutMe: updated.bio,
                avatarUrl: updated.avatarUrl,
            };
        } catch (error) {
            const isUniqueConflict =
                error instanceof Error && 'code' in error && error.code === 'P2002';

            if (isUniqueConflict) {
                throw new RpcException({
                    statusCode: 409,
                    message: 'Username is already taken',
                });
            }

            throw error;
        }
    }

    private parseAndValidateDateOfBirth(raw: string): Date {
        const match = raw.match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (!match) {
            throw new RpcException({
                statusCode: 400,
                message: 'Date of birth must be in YYYY-MM-DD format',
            });
        }

        const year = Number(match[1]);
        const month = Number(match[2]);
        const day = Number(match[3]);

        const date = new Date(Date.UTC(year, month - 1, day));
        const isValidCalendarDate =
            date.getUTCFullYear() === year &&
            date.getUTCMonth() === month - 1 &&
            date.getUTCDate() === day;

        if (!isValidCalendarDate) {
            throw new RpcException({
                statusCode: 400,
                message: 'Invalid date of birth',
            });
        }

        const today = new Date();
        if (date.getTime() > today.getTime()) {
            throw new RpcException({
                statusCode: 400,
                message: 'Date of birth cannot be in the future',
            });
        }

        let age = today.getUTCFullYear() - year;
        const monthDiff = today.getUTCMonth() + 1 - month;
        if (monthDiff < 0 || (monthDiff === 0 && today.getUTCDate() < day)) {
            age--;
        }

        if (age < 13) {
            throw new RpcException({
                statusCode: 400,
                message: 'A user under 13 cannot create a profile',
            });
        }

        return date;
    }
}