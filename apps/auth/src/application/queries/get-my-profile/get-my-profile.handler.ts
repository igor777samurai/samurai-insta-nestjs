import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { RpcException } from '@nestjs/microservices';
import { PrismaAuthRepository } from '../../../infrastructure/prisma-auth.repository';

export class GetMyProfileQuery {
    constructor(public readonly userId: number) {}
}

@QueryHandler(GetMyProfileQuery)
export class GetMyProfileHandler implements IQueryHandler<GetMyProfileQuery> {
    constructor(private readonly authRepository: PrismaAuthRepository) {}

    async execute(query: GetMyProfileQuery) {
        const user = await this.authRepository.findProfileById(query.userId);

        if (!user) {
            throw new RpcException({
                statusCode: 404,
                message: 'User not found',
            });
        }

        return {
            id: user.id,
            username: user.username,
            firstName: user.firstName,
            lastName: user.lastName,
            dateOfBirth: user.dateOfBirth
                ? user.dateOfBirth.toISOString().slice(0, 10)
                : null,
            country: user.country,
            city: user.city,
            aboutMe: user.bio,
            avatarUrl: user.avatarUrl,
        };
    }
}