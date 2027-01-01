import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../../core/prisma.service';

@Injectable()
export class PrismaLocationQueryRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findCountries(search?: string) {
    const trimmed = search?.trim();

    return this.prisma.country.findMany({
      where: trimmed
        ? {
            name: {
              contains: trimmed,
              mode: 'insensitive',
            },
          }
        : undefined,
      select: {
        id: true,
        name: true,
        code: true,
      },
      orderBy: { name: 'asc' },
    });
  }

  async findCountryById(id: number) {
    return this.prisma.country.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        code: true,
      },
    });
  }

  async findCitiesByCountryId(countryId: number, search?: string) {
    const trimmed = search?.trim();

    return this.prisma.city.findMany({
      where: {
        countryId,
        ...(trimmed
          ? {
              name: {
                contains: trimmed,
                mode: 'insensitive',
              },
            }
          : {}),
      },
      select: {
        id: true,
        name: true,
      },
      orderBy: { name: 'asc' },
    });
  }

  async findCityById(id: number) {
    return this.prisma.city.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        countryId: true,
      },
    });
  }
}
