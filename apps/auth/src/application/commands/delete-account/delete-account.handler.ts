import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { RpcException } from '@nestjs/microservices';
import { PrismaUserRepository } from '../../../infrastructure/persistence/repositories/prisma-user.repository';

export class DeleteAccountCommand {
    constructor(public readonly userId: number) {}
}

@CommandHandler(DeleteAccountCommand)
export class DeleteAccountHandler
    implements ICommandHandler<DeleteAccountCommand>
{
    constructor( private readonly userRepository: PrismaUserRepository,) {}

    async execute(command: DeleteAccountCommand): Promise<{ deleted: boolean; avatarFileKey: string | null }> {
        const result = await this.userRepository.deleteUserById(command.userId);

        if (!result.deleted) {
            throw new RpcException({
                statusCode: 404,
                message: 'User not found',
            });
        }

        return result;
    }
}