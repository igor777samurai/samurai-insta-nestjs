import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { RpcException } from '@nestjs/microservices';
import {
    PrismaUserQueryRepository
} from '../../../infrastructure/persistence/query-repositories/prisma-user.query-repository';

export class GetMyProfileQuery {
    constructor(public readonly userId: number) {}
}

@QueryHandler(GetMyProfileQuery)
export class GetMyProfileHandler implements IQueryHandler<GetMyProfileQuery> {
    constructor(
      private readonly userQueryRepository: PrismaUserQueryRepository,
    ) {}

    async execute(query: GetMyProfileQuery) {
        const user = await this.userQueryRepository.findProfileById(query.userId);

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