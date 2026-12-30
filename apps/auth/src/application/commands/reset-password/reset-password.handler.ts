import {
  BadRequestException,
} from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { TokenHashService } from '../../../infrastructure/security/token-hash.service';
import { PasswordHashService } from '../../../infrastructure/security/password-hash.service';
import {
  PrismaPasswordResetRepository
} from '../../../infrastructure/persistence/repositories/prisma-password-reset.repository';

export class ResetPasswordCommand {
  constructor(
    public readonly token: string,
    public readonly newPassword: string,
  ) {}
}

@CommandHandler(ResetPasswordCommand)
export class ResetPasswordHandler
  implements ICommandHandler<ResetPasswordCommand>
{
  constructor(
    private readonly passwordResetRepository: PrismaPasswordResetRepository,
    private readonly tokenHashService: TokenHashService,
    private readonly passwordService: PasswordHashService,
  ) {}

  async execute(command: ResetPasswordCommand): Promise<void> {
    const tokenHash = this.tokenHashService.hash(command.token);

    const newPasswordHash = await this.passwordService.hash(
      command.newPassword,
    );

    const isReset = await this.passwordResetRepository.resetPasswordWithToken(
      tokenHash,
      newPasswordHash,
    );

    if (!isReset) {
      throw new BadRequestException(
        'Password reset link is invalid or expired',
      );
    }
  }
}