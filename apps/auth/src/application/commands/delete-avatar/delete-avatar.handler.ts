import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { RpcException } from '@nestjs/microservices';
import { PrismaAuthRepository } from '../../../infrastructure/prisma-auth.repository';

export class DeleteAvatarCommand {
    constructor(public readonly userId: number) {}
}

@CommandHandler(DeleteAvatarCommand)
export class DeleteAvatarHandler
    implements ICommandHandler<DeleteAvatarCommand>
{
    constructor(private readonly authRepository: PrismaAuthRepository) {}

    async execute(command: DeleteAvatarCommand) {
        const user = await this.authRepository.findProfileById(command.userId);
        if (!user) {
            throw new RpcException({
                statusCode: 404,
                message: 'User not found',
            });
        }

        const avatarFileKey = user.avatarFileKey;

        if (user.avatarUrl || user.avatarFileKey) {
            await this.authRepository.updateAvatar(command.userId, {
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