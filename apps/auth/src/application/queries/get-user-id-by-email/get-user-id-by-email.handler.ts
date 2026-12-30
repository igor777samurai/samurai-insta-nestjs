import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { RpcException } from '@nestjs/microservices';
import {
    PrismaUserQueryRepository
} from '../../../infrastructure/persistence/query-repositories/prisma-user.query-repository';

export class GetUserIdByEmailQuery {
    constructor(public readonly email: string) {}
}

@QueryHandler(GetUserIdByEmailQuery)
export class GetUserIdByEmailHandler
    implements IQueryHandler<GetUserIdByEmailQuery>
{
    constructor(
      private readonly userQueryRepository: PrismaUserQueryRepository,
    ) {}

    async execute(query: GetUserIdByEmailQuery): Promise<{ userId: number }> {
        const normalizedEmail = query.email.trim().toLowerCase();
        const user = await this.userQueryRepository.findByEmail(normalizedEmail);

        if (!user) {
            throw new RpcException({
                statusCode: 404,
                message: 'User not found',
            });
        }

        return { userId: user.id };
    }
}