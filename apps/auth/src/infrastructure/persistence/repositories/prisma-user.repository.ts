import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../../core/prisma.service';
import {
  CreateAuthUserData,
  UpdateProfileData,
} from './auth.repository.types';

@Injectable()
export class PrismaUserRepository {
  constructor(private readonly prisma: PrismaService) {}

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

  async verifyUserEmail(userId: number) {
    return this.prisma.user.update({
      where: { id: userId },
      data: { isEmailVerified: true },
      select: {
        id: true,
        name: true,
        email: true,
        isEmailVerified: true,
      },
    });
  }

  async deleteUserById(
    userId: number,
  ): Promise<{ deleted: boolean; avatarFileKey: string | null }> {
    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({
        where: { id: userId },
        select: { avatarFileKey: true },
      });

      if (!user) {
        return { deleted: false, avatarFileKey: null };
      }

      const result = await tx.user.deleteMany({
        where: { id: userId },
      });

      return {
        deleted: result.count > 0,
        avatarFileKey: user.avatarFileKey,
      };
    });
  }

  async updateProfile(userId: number, data: UpdateProfileData) {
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
    data: {
      avatarUrl: string | null;
      avatarFileKey: string | null;
    },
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