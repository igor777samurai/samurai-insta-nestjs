import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { RpcException } from '@nestjs/microservices';
import { TokenHashService } from '../../../infrastructure/security/token-hash.service';
import { PrismaEmailVerificationRepository } from '../../../infrastructure/persistence/repositories/prisma-email-verification.repository';
import { PrismaUserRepository } from '../../../infrastructure/persistence/repositories/prisma-user.repository';
import { PrismaEmailVerificationQueryRepository } from '../../../infrastructure/persistence/query-repositories/prisma-email-verification.query-repository';

export class VerifyEmailCommand {
  constructor(public readonly token: string) {}
}

@CommandHandler(VerifyEmailCommand)
export class VerifyEmailHandler implements ICommandHandler<VerifyEmailCommand> {
  constructor(
    private readonly emailVerificationRepository: PrismaEmailVerificationRepository,
    private readonly emailVerificationQueryRepository: PrismaEmailVerificationQueryRepository,
    private readonly userRepository: PrismaUserRepository,
    private readonly tokenHashService: TokenHashService,
  ) {}

  async execute(command: VerifyEmailCommand) {
    const tokenHash = this.tokenHashService.hash(command.token);

    const verificationToken =
      await this.emailVerificationQueryRepository.findEmailVerificationTokenByHash(
        tokenHash,
      );

    if (
      !verificationToken ||
      verificationToken.usedAt ||
      verificationToken.expiresAt < new Date()
    ) {
      throw new RpcException({
        statusCode: 400,
        message: 'Invalid or expired email verification token',
      });
    }

    await this.emailVerificationRepository.markEmailVerificationTokenAsUsed(
      tokenHash,
    );

    const user = await this.userRepository.verifyUserEmail(
      verificationToken.userId,
    );

    return {
      id: user.id,
      username: user.name,
      email: user.email,
      isEmailVerified: user.isEmailVerified,
    };
  }
}
