import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../../core/prisma.service';

@Injectable()
export class PrismaSessionQueryRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findRefreshTokenByHash(tokenHash: string) {
    return this.prisma.refreshToken.findUnique({
      where: { tokenHash },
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
            expiresAt: { gt: new Date() },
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
            expiresAt: { gt: new Date() },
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
}
