import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { RpcException } from '@nestjs/microservices';
import {
    PrismaUserQueryRepository
} from '../../../infrastructure/persistence/query-repositories/prisma-user.query-repository';
import { PrismaUserRepository } from '../../../infrastructure/persistence/repositories/prisma-user.repository';

export class UpdateAvatarCommand {
    constructor(
        public readonly userId: number,
        public readonly avatarUrl: string,
        public readonly avatarFileKey: string,
    ) {}
}

@CommandHandler(UpdateAvatarCommand)
export class UpdateAvatarHandler
    implements ICommandHandler<UpdateAvatarCommand>
{
    constructor( private readonly userRepository: PrismaUserRepository,
                 private readonly userQueryRepository: PrismaUserQueryRepository
    ) {}

    async execute(command: UpdateAvatarCommand) {
        const user = await this.userQueryRepository.findProfileById(command.userId);
        if (!user) {
            throw new RpcException({
                statusCode: 404,
                message: 'User not found',
            });
        }

        const oldAvatarFileKey = user.avatarFileKey;

        const updated = await this.userRepository.updateAvatar(command.userId, {
            avatarUrl: command.avatarUrl,
            avatarFileKey: command.avatarFileKey,
        });

        return {
            avatarUrl: updated.avatarUrl,
            oldAvatarFileKey,
        };
    }
}