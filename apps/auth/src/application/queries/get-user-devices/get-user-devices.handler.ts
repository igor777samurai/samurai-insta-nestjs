import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import {
  PrismaSessionQueryRepository
} from '../../../infrastructure/persistence/query-repositories/prisma-session.query-repository';

export class GetUserDevicesQuery {
  constructor(
    public readonly userId: number,
  ) {}
}

@QueryHandler(GetUserDevicesQuery)
export class GetUserDevicesHandler
  implements IQueryHandler<GetUserDevicesQuery>
{
  constructor(
    private readonly sessionQueryRepository: PrismaSessionQueryRepository,
  ) {}

  async execute(query: GetUserDevicesQuery) {
    return this.sessionQueryRepository.findDevicesByUserId(query.userId);
  }
}