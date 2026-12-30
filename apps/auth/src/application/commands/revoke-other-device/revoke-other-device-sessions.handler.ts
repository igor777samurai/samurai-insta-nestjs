import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { PrismaSessionRepository } from '../../../infrastructure/persistence/repositories/prisma-session.repository';

export class RevokeOtherDeviceSessionsCommand {
  constructor(
    public readonly userId: number,
    public readonly currentDeviceId: number,
  ) {}
}

@CommandHandler(RevokeOtherDeviceSessionsCommand)
export class RevokeOtherDeviceSessionsHandler
  implements ICommandHandler<RevokeOtherDeviceSessionsCommand>
{
  constructor(
    private readonly sessionRepository: PrismaSessionRepository,
  ) {}

  async execute(command: RevokeOtherDeviceSessionsCommand) {
    return this.sessionRepository.revokeOtherDeviceSessions(
      command.userId,
      command.currentDeviceId,
    );
  }
}