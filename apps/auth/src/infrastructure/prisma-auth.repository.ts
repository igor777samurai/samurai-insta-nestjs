import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../core/prisma.service';

export interface CreateAuthUserData {
  username: string;
  name: string;
  email: string;
  passwordHash: string | null;
}

export interface CreateRefreshTokenData {
  tokenHash: string;
  expiresAt: Date;
  userId: number;
  deviceId: number;
}

export interface CreateEmailVerificationTokenData {
  tokenHash: string;
  expiresAt: Date;
  userId: number;
}

export interface CreatePasswordResetTokenData {
  tokenHash: string;
  expiresAt: Date;
  userId: number;
}

export interface CreateOAuthUserData {
  provider: 'GOOGLE' | 'GITHUB';
  providerAccountId: string;
  email: string;
  name: string;
  avatarUrl?: string | null;
}

@Injectable()
export class PrismaAuthRepository {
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

  async create(data: CreateAuthUserData) {
    return this.prisma.user.create({
      data,
      select: {
        id: true,
        username: true,
        name: true,
        email: true,
        createdAt: true,
        isEmailVerified: true,
      },
    });
  }

  async createRefreshToken(data: CreateRefreshTokenData) {
    return this.prisma.refreshToken.create({
      data,
    });
  }

  async findRefreshTokenByHash(tokenHash: string) {
    return this.prisma.refreshToken.findUnique({
      where: { tokenHash },
    });
  }

  async revokeRefreshTokenByHash(tokenHash: string) {
    return this.prisma.refreshToken.updateMany({
      where: {
        tokenHash,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });
  }

  async createEmailVerificationToken(
    data: CreateEmailVerificationTokenData,
  ) {
    return this.prisma.emailVerificationToken.create({
      data,
    });
  }

  async findEmailVerificationTokenByHash(tokenHash: string) {
    return this.prisma.emailVerificationToken.findUnique({
      where: { tokenHash },
    });
  }

  async markEmailVerificationTokenAsUsed(tokenHash: string) {
    return this.prisma.emailVerificationToken.updateMany({
      where: {
        tokenHash,
        usedAt: null,
      },
      data: {
        usedAt: new Date(),
      },
    });
  }

  async verifyUserEmail(userId: number) {
    return this.prisma.user.update({
      where: { id: userId },
      data: {
        isEmailVerified: true,
      },
      select: {
        id: true,
        name: true,
        email: true,
        isEmailVerified: true,
      },
    });
  }

  async createUserWithEmailVerificationToken(
    userData: CreateAuthUserData,
    tokenData: Omit<CreateEmailVerificationTokenData, 'userId'>,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: userData,
        select: {
          id: true,
          username: true,
          name: true,
          email: true,
          createdAt: true,
          isEmailVerified: true,
        },
      });

      await tx.emailVerificationToken.create({
        data: {
          ...tokenData,
          userId: user.id,
        },
      });

      return user;
    });
  }


  async deleteUserById(
      userId: number,
  ): Promise<{ deleted: boolean; avatarFileKey: string | null }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { avatarFileKey: true },
    });

    if (!user) {
      return { deleted: false, avatarFileKey: null };
    }

    const result = await this.prisma.user.deleteMany({
      where: { id: userId },
    });

    return {
      deleted: result.count > 0,
      avatarFileKey: user.avatarFileKey,
    };
  }

  async createPasswordResetToken(data: CreatePasswordResetTokenData) {
    return this.prisma.passwordResetToken.create({
      data,
    });
  }

  async resetPasswordWithToken(
    tokenHash: string,
    newPasswordHash: string,
  ): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const token = await tx.passwordResetToken.findUnique({
        where: { tokenHash },
      });

      if (
        !token ||
        token.usedAt ||
        token.expiresAt <= new Date()
      ) {
        return false;
      }

      // Помечаем токен использованным. updateMany защищает
      // от повторного использования при параллельных запросах.
      const consumed = await tx.passwordResetToken.updateMany({
        where: {
          id: token.id,
          usedAt: null,
          expiresAt: { gt: new Date() },
        },
        data: {
          usedAt: new Date(),
        },
      });

      if (consumed.count === 0) {
        return false;
      }

      await tx.user.update({
        where: { id: token.userId },
        data: { passwordHash: newPasswordHash },
      });

      // Отзываем все активные refresh-токены пользователя.
      await tx.refreshToken.updateMany({
        where: {
          userId: token.userId,
          revokedAt: null,
        },
        data: {
          revokedAt: new Date(),
        },
      });

      // Остальные неиспользованные ссылки тоже становятся недействительными.
      await tx.passwordResetToken.updateMany({
        where: {
          userId: token.userId,
          usedAt: null,
        },
        data: {
          usedAt: new Date(),
        },
      });

      return true;
    });
  }

  async createDevice(data: {
    userId: number;
    name: string;
    userAgent: string;
    ipAddress: string;
  }) {
    return this.prisma.device.create({
      data,
    });
  }

  async findActiveDeviceSession(deviceId: number, userId: number) {
    return this.prisma.device.findFirst({
      where: {
        id: deviceId,
        userId,
        refreshTokens: {
          some: {
            revokedAt: null,
            expiresAt: {
              gt: new Date(),
            },
          },
        },
      },
    });
  }

  async findDevicesByUserId(userId: number) {
    return this.prisma.device.findMany({
      where: {
        userId,
        refreshTokens: {
          some: {
            revokedAt: null,
            expiresAt: {
              gt: new Date(),
            },
          },
        },
      },
      select: {
        id: true,
        name: true,
        ipAddress: true,
        lastActiveAt: true,
        createdAt: true,
      },
      orderBy: {
        lastActiveAt: 'desc',
      },
    });
  }

  async revokeDeviceSession(deviceId: number, userId: number) {
    return this.prisma.refreshToken.updateMany({
      where: {
        deviceId,
        userId,
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
    });
  }

  async revokeOtherDeviceSessions(
    userId: number,
    currentDeviceId: number,
  ) {
    return this.prisma.refreshToken.updateMany({
      where: {
        userId,
        deviceId: {
          not: currentDeviceId,
        },
        revokedAt: null,
      },
      data: {
        revokedAt: new Date(),
      },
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
        username: {
          startsWith: 'client',
        },
      },
      select: {
        username: true,
      },
    });

    const maxNumber = users.reduce((max, user) => {
      const match = user.username?.match(/^client(\d+)$/);
      const number = match ? Number(match[1]) : 0;

      return Math.max(max, number);
    }, 0);

    return `client${maxNumber + 1}`;
  }

  async createOAuthUser(data: CreateOAuthUserData) {
    for (let attempt = 0; attempt < 5; attempt++) {
      try {
        return await this.prisma.$transaction(async (tx) => {
          const username = await this.generateUsername();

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

  async countVerifiedUsers(): Promise<number> {
    return this.prisma.user.count({
      where: {
        isEmailVerified: true,
      },
    });
  }

  async findByUsername(username: string) {
    return this.prisma.user.findUnique({
      where: { username },
    });
  }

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
      select: { id: true, name: true, code: true },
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
      select: { id: true, name: true, countryId: true },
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

  async updateProfile(
      userId: number,
      data: {
        username: string;
        firstName: string;
        lastName: string;
        name: string;
        dateOfBirth: Date | null;
        countryId: number | null;
        cityId: number | null;
        bio: string | null;
      },
  ) {
    return this.prisma.user.update({
      where: { id: userId },
      data,
      select: {
        id: true,
        username: true,
        firstName: true,
        lastName: true,
        dateOfBirth: true,
        bio: true,
        avatarUrl: true,
        country: {
          select: { id: true, name: true },
        },
        city: {
          select: { id: true, name: true },
        },
      },
    });
  }

  async updateAvatar(
      userId: number,
      data: { avatarUrl: string | null; avatarFileKey: string | null },
  ) {
    return this.prisma.user.update({
      where: { id: userId },
      data,
      select: {
        id: true,
        avatarUrl: true,
        avatarFileKey: true,
      },
    });
  }
}
