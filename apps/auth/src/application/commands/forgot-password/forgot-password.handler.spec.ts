import {
  PrismaUserQueryRepository,
} from '../../../infrastructure/persistence/query-repositories/prisma-user.query-repository';

jest.mock('../../../infrastructure/persistence/query-repositories/prisma-user.query-repository', () => ({
  PrismaUserQueryRepository: class PrismaUserQueryRepository {},
}));

jest.mock('../../../infrastructure/persistence/repositories/prisma-password-reset.repository', () => ({
  PrismaPasswordResetRepository: class PrismaPasswordResetRepository {},
}));

import { RpcException } from '@nestjs/microservices';
import { ForgotPasswordCommand, ForgotPasswordHandler } from './forgot-password.handler';
import {
  PrismaPasswordResetRepository,
} from '../../../infrastructure/persistence/repositories/prisma-password-reset.repository';
import { PasswordResetService } from '../../../infrastructure/security/password-reset.service';
import { NodemailerService } from '../../../infrastructure/email/nodemailer.service';
import { RecaptchaService } from '../../../infrastructure/security/recaptcha.service';

describe('ForgotPasswordHandler', () => {
  let handler: ForgotPasswordHandler;

  let userQueryRepository: {
    findByEmail: jest.Mock;
  };

  let passwordResetRepository: {
    createPasswordResetToken: jest.Mock;
  };

  let passwordResetService: {
    createTokenData: jest.Mock;
  };

  let nodemailerService: {
    sendPasswordResetEmail: jest.Mock;
  };

  let recaptchaService: {
    verifyForgotPassword: jest.Mock;
  };

  const email = 'test@example.com';
  const recaptchaToken = 'valid-recaptcha-token';
  const resetToken = 'password-reset-token';
  const user = {
    id: 1,
    email,
  };

  const tokenData = {
    tokenHash: 'hashed-reset-token',
    expiresAt: new Date(Date.now() + 60_000),
  };

  beforeEach(() => {
    userQueryRepository = {
      findByEmail: jest.fn().mockResolvedValue(user),
    };

    passwordResetRepository = {
      createPasswordResetToken: jest.fn().mockResolvedValue(undefined),
    };

    passwordResetService = {
      createTokenData: jest.fn().mockReturnValue({
        token: resetToken,
        tokenData,
      }),
    };

    nodemailerService = {
      sendPasswordResetEmail: jest.fn().mockResolvedValue(undefined),
    };

    recaptchaService = {
      verifyForgotPassword: jest.fn().mockResolvedValue(true),
    };

    handler = new ForgotPasswordHandler(
      userQueryRepository as unknown as PrismaUserQueryRepository,
      passwordResetRepository as unknown as PrismaPasswordResetRepository,
      passwordResetService as unknown as PasswordResetService,
      nodemailerService as unknown as NodemailerService,
      recaptchaService as unknown as RecaptchaService,
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should create reset token and send password reset email', async () => {
    await expect(
      handler.execute(
        new ForgotPasswordCommand(email, recaptchaToken),
      ),
    ).resolves.toBeUndefined();

    expect(recaptchaService.verifyForgotPassword).toHaveBeenCalledWith(
      recaptchaToken,
    );

    expect(userQueryRepository.findByEmail).toHaveBeenCalledWith(email);

    expect(passwordResetService.createTokenData).toHaveBeenCalled();

    expect(passwordResetRepository.createPasswordResetToken).toHaveBeenCalledWith({
      ...tokenData,
      userId: user.id,
    });

    expect(nodemailerService.sendPasswordResetEmail).toHaveBeenCalledWith(
      user.email,
      resetToken,
    );
  });

  it('should reject when reCAPTCHA verification fails', async () => {
    recaptchaService.verifyForgotPassword.mockResolvedValue(false);

    await expect(
      handler.execute(
        new ForgotPasswordCommand(email, recaptchaToken),
      ),
    ).rejects.toThrow(RpcException);

    expect(userQueryRepository.findByEmail).not.toHaveBeenCalled();
    expect(passwordResetService.createTokenData).not.toHaveBeenCalled();
    expect(nodemailerService.sendPasswordResetEmail).not.toHaveBeenCalled();
  });

  it('should not reveal whether user exists when email is not registered', async () => {
    userQueryRepository.findByEmail.mockResolvedValue(null);

    await expect(
      handler.execute(
        new ForgotPasswordCommand(email, recaptchaToken),
      ),
    ).resolves.toBeUndefined();

    expect(passwordResetService.createTokenData).not.toHaveBeenCalled();
    expect(passwordResetRepository.createPasswordResetToken).not.toHaveBeenCalled();
    expect(nodemailerService.sendPasswordResetEmail).not.toHaveBeenCalled();
  });

  it('should create password reset token for the correct user', async () => {
    await handler.execute(
      new ForgotPasswordCommand(email, recaptchaToken),
    );

    expect(passwordResetRepository.createPasswordResetToken).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: user.id,
        tokenHash: tokenData.tokenHash,
      }),
    );
  });

  it('should send reset email to the user with generated token', async () => {
    await handler.execute(
      new ForgotPasswordCommand(email, recaptchaToken),
    );

    expect(nodemailerService.sendPasswordResetEmail).toHaveBeenCalledWith(
      email,
      resetToken,
    );
  });

  it('should propagate email sending errors', async () => {
    nodemailerService.sendPasswordResetEmail.mockRejectedValue(
      new Error('SMTP connection failed'),
    );

    await expect(
      handler.execute(
        new ForgotPasswordCommand(email, recaptchaToken),
      ),
    ).rejects.toThrow('SMTP connection failed');

    expect(passwordResetRepository.createPasswordResetToken).toHaveBeenCalled();
  });
});