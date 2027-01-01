import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../../../core/prisma.service';

@Injectable()
export class PrismaEmailVerificationQueryRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findEmailVerificationTokenByHash(tokenHash: string) {
    return this.prisma.emailVerificationToken.findUnique({
      where: { tokenHash },
    });
  }
}
