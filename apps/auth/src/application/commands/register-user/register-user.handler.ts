import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { RpcException } from '@nestjs/microservices';
import { EmailVerificationService } from '../../../infrastructure/security/email-verification.service';
import { NodemailerService } from '../../../infrastructure/email/nodemailer.service';
import { PasswordHashService } from '../../../infrastructure/security/password-hash.service';
import {
  PrismaUserQueryRepository
} from '../../../infrastructure/persistence/query-repositories/prisma-user.query-repository';
import {
  PrismaEmailVerificationRepository
} from '../../../infrastructure/persistence/repositories/prisma-email-verification.repository';

export interface RegisterUserData {
  username: string;
  email: string;
  password: string;
  passwordConfirmation: string;
  acceptedTerms: boolean;
}

export class RegisterUserCommand {
  constructor(public readonly data: RegisterUserData) {}
}

@CommandHandler(RegisterUserCommand)
export class RegisterUserHandler
  implements ICommandHandler<RegisterUserCommand>
{
  constructor(
    private readonly userQueryRepository: PrismaUserQueryRepository,
    private readonly emailVerificationRepository: PrismaEmailVerificationRepository,
    private readonly emailVerificationService: EmailVerificationService,
    private readonly nodemailerService: NodemailerService,
    private readonly passwordHashService: PasswordHashService,
  ) {}

  async execute(command: RegisterUserCommand) {
    const {
      username,
      email,
      password,
      passwordConfirmation,
      acceptedTerms,
    } = command.data;

    if (password !== passwordConfirmation) {
      throw new RpcException({
        statusCode: 400,
        message: 'Passwords do not match',
      });
    }

    if (!acceptedTerms) {
      throw new RpcException({
        statusCode: 400,
        message: 'You must accept the Terms of Service and Privacy Policy',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser =
      await this.userQueryRepository.findByEmail(normalizedEmail);

    if (existingUser) {
      throw new RpcException({
        statusCode: 409,
        message: 'Email already registered',
      });
    }

    const passwordHash = await this.passwordHashService.hash(password);

    const { token, tokenData } =
      this.emailVerificationService.createTokenData();

    const normalizedUsername = username.trim();

    const user = await this.emailVerificationRepository.createUserWithEmailVerificationToken(
      {
        username: normalizedUsername,
        name: username.trim(),
        email: normalizedEmail,
        passwordHash,
      },
      tokenData,
    );

    try {
      await this.nodemailerService.sendRegistrationEmail(
        user.email,
        token,
      );
    } catch (error) {
      console.error('Send registration email error:', error);
    }

    return {
      id: user.id,
      username: user.username,
      name: user.name,
      email: user.email,
      isEmailVerified: user.isEmailVerified,
    };
  }
}
