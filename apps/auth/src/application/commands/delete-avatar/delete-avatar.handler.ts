import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { RpcException } from '@nestjs/microservices';
import { PrismaUserRepository } from '../../../infrastructure/persistence/repositories/prisma-user.repository';
import {
    PrismaUserQueryRepository
} from '../../../infrastructure/persistence/query-repositories/prisma-user.query-repository';

export class DeleteAvatarCommand {
    constructor(public readonly userId: number) {}
}

@CommandHandler(DeleteAvatarCommand)
export class DeleteAvatarHandler
    implements ICommandHandler<DeleteAvatarCommand>
{
    constructor(private readonly userRepository: PrismaUserRepository,
                private readonly userQueryRepository: PrismaUserQueryRepository,) {}

    async execute(command: DeleteAvatarCommand) {
        const user = await this.userQueryRepository.findProfileById(command.userId);
        if (!user) {
            throw new RpcException({
                statusCode: 404,
                message: 'User not found',
            });
        }

        const avatarFileKey = user.avatarFileKey;

        if (user.avatarUrl || user.avatarFileKey) {
            await this.userRepository.updateAvatar(command.userId, {
                avatarUrl: null,
                avatarFileKey: null,
            });
        }

        return {
            deleted: true,
            avatarFileKey,
        };
    }
}