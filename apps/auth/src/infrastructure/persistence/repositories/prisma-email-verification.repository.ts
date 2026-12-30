import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../../core/prisma.service';
import {
  CreateAuthUserData,
  CreateEmailVerificationTokenData,
} from './auth.repository.types';

@Injectable()
export class PrismaEmailVerificationRepository {
  constructor(private readonly prisma: PrismaService) {}

  async createEmailVerificationToken(
    data: CreateEmailVerificationTokenData,
  ) {
    return this.prisma.emailVerificationToken.create({ data });
  }

  async markEmailVerificationTokenAsUsed(tokenHash: string) {
    return this.prisma.emailVerificationToken.updateMany({
      where: {
        tokenHash,
        usedAt: null,
      },
      data: { usedAt: new Date() },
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
}