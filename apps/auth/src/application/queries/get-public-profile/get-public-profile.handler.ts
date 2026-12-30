import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { RpcException } from '@nestjs/microservices';
import { PrismaAuthRepository } from '../../../infrastructure/prisma-auth.repository';

export class GetPublicProfileQuery {
    constructor(public readonly userId: number) {}
}

@QueryHandler(GetPublicProfileQuery)
export class GetPublicProfileHandler
    implements IQueryHandler<GetPublicProfileQuery>
{
    constructor(private readonly authRepository: PrismaAuthRepository) {}

    async execute(query: GetPublicProfileQuery) {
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
            aboutMe: user.bio,
            avatarUrl: user.avatarUrl,
        };
    }
}