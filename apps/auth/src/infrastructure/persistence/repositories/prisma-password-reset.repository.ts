import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../../core/prisma.service';
import { CreatePasswordResetTokenData } from './auth.repository.types';

@Injectable()
export class PrismaPasswordResetRepository {
  constructor(private readonly prisma: PrismaService) {}

  async createPasswordResetToken(data: CreatePasswordResetTokenData) {
    return this.prisma.passwordResetToken.create({ data });
  }

  async resetPasswordWithToken(
    tokenHash: string,
    newPasswordHash: string,
  ): Promise<boolean> {
    return this.prisma.$transaction(async (tx) => {
      const now = new Date();

      const token = await tx.passwordResetToken.findUnique({
        where: { tokenHash },
      });

      if (!token || token.usedAt || token.expiresAt <= now) {
        return false;
      }

      const consumed = await tx.passwordResetToken.updateMany({
        where: {
          id: token.id,
          usedAt: null,
          expiresAt: { gt: now },
        },
        data: { usedAt: now },
      });

      if (consumed.count === 0) {
        return false;
      }

      await tx.user.update({
        where: { id: token.userId },
        data: { passwordHash: newPasswordHash },
      });

      await tx.refreshToken.updateMany({
        where: {
          userId: token.userId,
          revokedAt: null,
        },
        data: { revokedAt: now },
      });

      await tx.passwordResetToken.updateMany({
        where: {
          userId: token.userId,
          usedAt: null,
        },
        data: { usedAt: now },
      });

      return true;
    });
  }
}
