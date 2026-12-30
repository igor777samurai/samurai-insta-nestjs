import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { PrismaAuthRepository } from '../../../infrastructure/prisma-auth.repository';

export class GetCountriesQuery {
    constructor(public readonly search?: string) {}
}

@QueryHandler(GetCountriesQuery)
export class GetCountriesHandler implements IQueryHandler<GetCountriesQuery> {
    constructor(private readonly authRepository: PrismaAuthRepository) {}

    async execute(query: GetCountriesQuery) {
        return this.authRepository.findCountries(query.search);
    }
}