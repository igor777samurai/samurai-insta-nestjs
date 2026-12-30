import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import {
  PrismaSessionQueryRepository
} from '../../../infrastructure/persistence/query-repositories/prisma-session.query-repository';

export class VerifyActiveSessionQuery {
  constructor(
    public readonly userId: number,
    public readonly sessionId: number,
  ) {}
}

@QueryHandler(VerifyActiveSessionQuery)
export class VerifyActiveSessionHandler
  implements IQueryHandler<VerifyActiveSessionQuery>
{
  constructor(
    private readonly sessionQueryRepository: PrismaSessionQueryRepository,
  ) {}

  async execute(query: VerifyActiveSessionQuery): Promise<boolean> {
    const session = await this.sessionQueryRepository.findActiveDeviceSession(
      query.sessionId,
      query.userId,
    );

    return Boolean(session);
  }
}