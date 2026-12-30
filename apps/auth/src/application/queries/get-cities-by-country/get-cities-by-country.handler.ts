import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { RpcException } from '@nestjs/microservices';
import { PrismaAuthRepository } from '../../../infrastructure/prisma-auth.repository';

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
    constructor(private readonly authRepository: PrismaAuthRepository) {}

    async execute(query: GetCitiesByCountryQuery) {
        const country = await this.authRepository.findCountryById(query.countryId);

        if (!country) {
            throw new RpcException({
                statusCode: 404,
                message: 'Country not found',
            });
        }

        return this.authRepository.findCitiesByCountryId(
            query.countryId,
            query.search,
        );
    }
}