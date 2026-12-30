import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../../core/prisma.service';
import { CreateRefreshTokenData } from './auth.repository.types';

@Injectable()
export class PrismaSessionRepository {
  constructor(private readonly prisma: PrismaService) {}

  async createRefreshToken(data: CreateRefreshTokenData) {
    return this.prisma.refreshToken.create({ data });
  }

  async revokeRefreshTokenByHash(tokenHash: string) {
    return this.prisma.refreshToken.updateMany({
      where: {
        tokenHash,
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
  }

  async createDevice(data: {
    userId: number;
    name: string;
    userAgent: string;
    ipAddress: string;
  }) {
    return this.prisma.device.create({ data });
  }

  async revokeDeviceSession(deviceId: number, userId: number) {
    return this.prisma.refreshToken.updateMany({
      where: {
        deviceId,
        userId,
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
  }

  async revokeOtherDeviceSessions(
    userId: number,
    currentDeviceId: number,
  ) {
    return this.prisma.refreshToken.updateMany({
      where: {
        userId,
        deviceId: { not: currentDeviceId },
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });
  }
}