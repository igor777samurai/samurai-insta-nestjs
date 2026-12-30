import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { PrismaSessionRepository } from '../../../infrastructure/persistence/repositories/prisma-session.repository';

export class RevokeDeviceSessionCommand {
  constructor(
    public readonly deviceId: number,
    public readonly userId: number,
  ) {}
}

@CommandHandler(RevokeDeviceSessionCommand)
export class RevokeDeviceSessionHandler
  implements ICommandHandler<RevokeDeviceSessionCommand>
{
  constructor(
    private readonly sessionRepository: PrismaSessionRepository,
  ) {}

  async execute(command: RevokeDeviceSessionCommand) {
    return this.sessionRepository.revokeDeviceSession(
      command.deviceId,
      command.userId,
    );
  }
}