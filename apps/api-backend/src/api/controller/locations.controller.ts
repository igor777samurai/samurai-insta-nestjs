import {
    Controller,
    Get,
    Inject,
    InternalServerErrorException,
    NotFoundException,
    Param,
    ParseIntPipe,
    Query,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import {
    ApiNotFoundResponse,
    ApiOkResponse,
    ApiOperation,
    ApiParam,
    ApiTags,
} from '@nestjs/swagger';
import { firstValueFrom } from 'rxjs';
import {
    CityResponseDto,
    CountryResponseDto,
    LocationsSearchQueryDto,
} from '../dto/locations.dto';

@ApiTags('Locations')
@Controller('locations')
export class LocationsController {
    constructor(
        @Inject('AUTH_SERVICE')
        private readonly authClient: ClientProxy,
    ) {}

    @Get('countries')
    @ApiOperation({ summary: 'Get list of countries' })
    @ApiOkResponse({ type: [CountryResponseDto] })
    async getCountries(@Query() query: LocationsSearchQueryDto) {
        try {
            return await firstValueFrom(
                this.authClient.send(
                    { cmd: 'auth.get-countries' },
                    { search: query.search },
                ),
            );
        } catch {
            throw new InternalServerErrorException('Internal server error');
        }
    }

    @Get('countries/:countryId/cities')
    @ApiOperation({ summary: 'Get list of cities by country ID' })
    @ApiParam({ name: 'countryId', type: Number, example: 1 })
    @ApiOkResponse({ type: [CityResponseDto] })
    @ApiNotFoundResponse({ description: 'Country not found' })
    async getCitiesByCountry(
        @Param('countryId', ParseIntPipe) countryId: number,
        @Query() query: LocationsSearchQueryDto,
    ) {
        try {
            return await firstValueFrom(
                this.authClient.send(
                    { cmd: 'auth.get-cities-by-country' },
                    { countryId, search: query.search },
                ),
            );
        } catch (error) {
            const rpcErr = error as { statusCode?: number; message?: string };
            if (rpcErr?.statusCode === 404) {
                throw new NotFoundException(rpcErr.message || 'Country not found');
            }

            throw new InternalServerErrorException('Internal server error');
        }
    }
}