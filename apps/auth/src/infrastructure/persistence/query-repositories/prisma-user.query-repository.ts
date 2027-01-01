import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../../core/prisma.service';

@Injectable()
export class PrismaUserQueryRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByEmail(email: string) {
    return this.prisma.user.findUnique({
      where: { email },
    });
  }

  async findById(id: number) {
    return this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        username: true,
        name: true,
        email: true,
        avatarUrl: true,
        isEmailVerified: true,
        createdAt: true,
      },
    });
  }

  async findByUsername(username: string) {
    return this.prisma.user.findUnique({
      where: { username },
    });
  }

  async findProfileById(userId: number) {
    return this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        firstName: true,
        lastName: true,
        dateOfBirth: true,
        bio: true,
        avatarUrl: true,
        avatarFileKey: true,
        country: {
          select: { id: true, name: true },
        },
        city: {
          select: { id: true, name: true },
        },
      },
    });
  }

  async countVerifiedUsers(): Promise<number> {
    return this.prisma.user.count({
      where: { isEmailVerified: true },
    });
  }

  async findOAuthAccount(
    provider: 'GOOGLE' | 'GITHUB',
    providerAccountId: string,
  ) {
    return this.prisma.oAuthAccount.findUnique({
      where: {
        provider_providerAccountId: {
          provider,
          providerAccountId,
        },
      },
      include: {
        user: true,
      },
    });
  }

  async generateUsername(): Promise<string> {
    const users = await this.prisma.user.findMany({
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

    return `client${maxNumber + 1}`;
  }
}
