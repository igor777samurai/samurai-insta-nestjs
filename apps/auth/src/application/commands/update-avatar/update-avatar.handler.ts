import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { RpcException } from '@nestjs/microservices';
import { PrismaAuthRepository } from '../../../infrastructure/prisma-auth.repository';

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
    constructor(private readonly authRepository: PrismaAuthRepository) {}

    async execute(command: UpdateAvatarCommand) {
        const user = await this.authRepository.findProfileById(command.userId);
        if (!user) {
            throw new RpcException({
                statusCode: 404,
                message: 'User not found',
            });
        }

        const oldAvatarFileKey = user.avatarFileKey;

        const updated = await this.authRepository.updateAvatar(command.userId, {
            avatarUrl: command.avatarUrl,
            avatarFileKey: command.avatarFileKey,
        });

        return {
            avatarUrl: updated.avatarUrl,
            oldAvatarFileKey,
        };
    }
}