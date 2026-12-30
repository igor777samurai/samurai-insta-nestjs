import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { RpcException } from '@nestjs/microservices';
import {
    PrismaUserQueryRepository
} from '../../../infrastructure/persistence/query-repositories/prisma-user.query-repository';

export class GetPublicProfileQuery {
    constructor(public readonly userId: number) {}
}

@QueryHandler(GetPublicProfileQuery)
export class GetPublicProfileHandler
    implements IQueryHandler<GetPublicProfileQuery>
{
    constructor(
      private readonly userQueryRepository: PrismaUserQueryRepository,
    ) {}

    async execute(query: GetPublicProfileQuery) {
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
            aboutMe: user.bio,
            avatarUrl: user.avatarUrl,
        };
    }
}