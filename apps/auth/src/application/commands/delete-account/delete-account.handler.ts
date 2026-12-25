import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { RpcException } from '@nestjs/microservices';
import { DeleteAccountCommand } from './delete-account.command';
import { PrismaAuthRepository } from '../../../infrastructure/prisma-auth.repository';

@CommandHandler(DeleteAccountCommand)
export class DeleteAccountHandler
    implements ICommandHandler<DeleteAccountCommand>
{
    constructor(private readonly authRepository: PrismaAuthRepository) {}

    async execute(command: DeleteAccountCommand): Promise<{ deleted: boolean; avatarFileKey: string | null }> {
        const result = await this.authRepository.deleteUserById(command.userId);

        if (!result.deleted) {
            throw new RpcException({
                statusCode: 404,
                message: 'User not found',
            });
        }

        return result;
    }
}