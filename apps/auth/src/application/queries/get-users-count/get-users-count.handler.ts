import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import {
    PrismaUserQueryRepository
} from '../../../infrastructure/persistence/query-repositories/prisma-user.query-repository';

export class GetUsersCountQuery {}

@QueryHandler(GetUsersCountQuery)
export class GetUsersCountHandler
    implements IQueryHandler<GetUsersCountQuery>
{
    constructor(
      private readonly userQueryRepository: PrismaUserQueryRepository,
    ) {}

    async execute(): Promise<{ totalUsers: number }> {
        const totalUsers = await this.userQueryRepository.countVerifiedUsers();
        return { totalUsers };
    }
}