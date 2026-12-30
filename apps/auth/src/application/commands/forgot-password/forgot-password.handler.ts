import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { PasswordResetService } from '../../../infrastructure/security/password-reset.service';
import { NodemailerService } from '../../../infrastructure/email/nodemailer.service';
import { RecaptchaService } from '../../../infrastructure/security/recaptcha.service';
import { RpcException } from '@nestjs/microservices';
import {
  PrismaUserQueryRepository
} from '../../../infrastructure/persistence/query-repositories/prisma-user.query-repository';
import {
  PrismaPasswordResetRepository
} from '../../../infrastructure/persistence/repositories/prisma-password-reset.repository';

export class ForgotPasswordCommand {
  constructor(
    public readonly email: string,
    public readonly recaptchaToken: string,
  ) {}
}

@CommandHandler(ForgotPasswordCommand)
export class ForgotPasswordHandler
  implements ICommandHandler<ForgotPasswordCommand>
{
  constructor(
    private readonly userQueryRepository: PrismaUserQueryRepository,
    private readonly passwordResetRepository: PrismaPasswordResetRepository,
    private readonly passwordResetService: PasswordResetService,
    private readonly nodemailerService: NodemailerService,
    private readonly recaptchaService: RecaptchaService,
  ) {}

  async execute(command: ForgotPasswordCommand): Promise<void> {
    const isRecaptchaValid =
      await this.recaptchaService.verifyForgotPassword(
        command.recaptchaToken,
      );

    if (!isRecaptchaValid) {
      throw new RpcException({
        statusCode: 400,
        message: 'reCAPTCHA verification failed',
      });
    }

    const user = await this.userQueryRepository.findByEmail(command.email);

    // Не раскрываем, существует ли пользователь с таким email.
    if (!user) {
      return;
    }

    const { token, tokenData } =
      this.passwordResetService.createTokenData();

    await this.passwordResetRepository.createPasswordResetToken({
      ...tokenData,
      userId: user.id,
    });

    await this.nodemailerService.sendPasswordResetEmail(
      user.email,
      token,
    );
  }
}