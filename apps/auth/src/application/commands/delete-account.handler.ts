import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { RpcException } from '@nestjs/microservices';
import { DeleteAccountCommand } from './delete-account.command';
import { PrismaAuthRepository } from '../../infrastructure/prisma-auth.repository';

@CommandHandler(DeleteAccountCommand)
export class DeleteAccountHandler
    implements ICommandHandler<DeleteAccountCommand>
{
    constructor(private readonly authRepository: PrismaAuthRepository) {}

    async execute(command: DeleteAccountCommand): Promise<{ deleted: boolean }> {
        const deleted = await this.authRepository.deleteUserById(command.userId);

        if (!deleted) {
            throw new RpcException({
                statusCode: 404,
                message: 'User not found',
            });
        }

        return { deleted: true };
    }
}