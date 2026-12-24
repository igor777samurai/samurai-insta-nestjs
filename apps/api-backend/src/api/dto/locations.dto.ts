import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class LocationsSearchQueryDto {
    @ApiPropertyOptional({
        description: 'Search filter by name',
        example: 'Bel',
    })
    @IsOptional()
    @IsString()
    @MaxLength(100)
    search?: string;
}

export class CountryResponseDto {
    @ApiProperty({ example: 1 })
    id: number;

    @ApiProperty({ example: 'Belarus' })
    name: string;

    @ApiProperty({ example: 'BY' })
    code: string;
}

export class CityResponseDto {
    @ApiProperty({ example: 2 })
    id: number;

    @ApiProperty({ example: 'Gomel' })
    name: string;
}