import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { GetUsersCountQuery } from './get-users-count.query';
import { PrismaAuthRepository } from '../../../infrastructure/prisma-auth.repository';

@QueryHandler(GetUsersCountQuery)
export class GetUsersCountHandler
    implements IQueryHandler<GetUsersCountQuery>
{
    constructor(private readonly authRepository: PrismaAuthRepository) {}

    async execute(): Promise<{ totalUsers: number }> {
        const totalUsers = await this.authRepository.countVerifiedUsers();
        return { totalUsers };
    }
}