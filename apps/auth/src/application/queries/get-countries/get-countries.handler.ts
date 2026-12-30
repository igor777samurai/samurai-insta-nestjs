import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import {
    PrismaLocationQueryRepository
} from '../../../infrastructure/persistence/query-repositories/prisma-location.query-repository';

export class GetCountriesQuery {
    constructor(public readonly search?: string) {}
}

@QueryHandler(GetCountriesQuery)
export class GetCountriesHandler implements IQueryHandler<GetCountriesQuery> {
    constructor(
      private readonly locationQueryRepository: PrismaLocationQueryRepository,
    ) {}

    async execute(query: GetCountriesQuery) {
        return this.locationQueryRepository.findCountries(query.search);
    }
}