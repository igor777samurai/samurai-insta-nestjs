import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { RpcException } from '@nestjs/microservices';
import {
    PrismaLocationQueryRepository
} from '../../../infrastructure/persistence/query-repositories/prisma-location.query-repository';

export class GetCitiesByCountryQuery {
    constructor(
        public readonly countryId: number,
        public readonly search?: string,
    ) {}
}

@QueryHandler(GetCitiesByCountryQuery)
export class GetCitiesByCountryHandler
    implements IQueryHandler<GetCitiesByCountryQuery>
{
    constructor(
      private readonly locationQueryRepository: PrismaLocationQueryRepository,
    ) {}

    async execute(query: GetCitiesByCountryQuery) {
        const country = await this.locationQueryRepository.findCountryById(query.countryId);

        if (!country) {
            throw new RpcException({
                statusCode: 404,
                message: 'Country not found',
            });
        }

        return this.locationQueryRepository.findCitiesByCountryId(
            query.countryId,
            query.search,
        );
    }
}