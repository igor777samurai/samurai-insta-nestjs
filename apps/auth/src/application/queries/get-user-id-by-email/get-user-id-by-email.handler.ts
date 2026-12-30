import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { RpcException } from '@nestjs/microservices';
import { GetUserIdByEmailQuery } from './get-user-id-by-email.query';
import { PrismaAuthRepository } from '../../../infrastructure/prisma-auth.repository';

@QueryHandler(GetUserIdByEmailQuery)
export class GetUserIdByEmailHandler
    implements IQueryHandler<GetUserIdByEmailQuery>
{
    constructor(private readonly authRepository: PrismaAuthRepository) {}

    async execute(query: GetUserIdByEmailQuery): Promise<{ userId: number }> {
        const normalizedEmail = query.email.trim().toLowerCase();
        const user = await this.authRepository.findByEmail(normalizedEmail);

        if (!user) {
            throw new RpcException({
                statusCode: 404,
                message: 'User not found',
            });
        }

        return { userId: user.id };
    }
}