import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../../core/prisma.service';
import { CreateOAuthUserData } from './auth.repository.types';

@Injectable()
export class PrismaOAuthRepository {
  constructor(private readonly prisma: PrismaService) {}

  async createOAuthUser(data: CreateOAuthUserData) {
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        return await this.prisma.$transaction(async (tx) => {
          const users = await tx.user.findMany({
            where: {
              username: { startsWith: 'client' },
            },
            select: { username: true },
          });

          const maxNumber = users.reduce((max, user) => {
            const match = user.username?.match(/^client(\d+)$/);
            const number = match ? Number(match[1]) : 0;
            return Math.max(max, number);
          }, 0);

          const username = `client${maxNumber + 1}`;

          const user = await tx.user.create({
            data: {
              username,
              name: data.name,
              email: data.email,
              passwordHash: null,
              avatarUrl: data.avatarUrl ?? null,
              isEmailVerified: true,
            },
          });

          await tx.oAuthAccount.create({
            data: {
              provider: data.provider,
              providerAccountId: data.providerAccountId,
              email: data.email,
              userId: user.id,
            },
          });

          return user;
        });
      } catch (error) {
        const isUniqueConflict =
          error instanceof Error &&
          'code' in error &&
          error.code === 'P2002';

        if (!isUniqueConflict || attempt === 4) {
          throw error;
        }
      }
    }

    throw new Error('Failed to generate a unique username');
  }
}