
jest.mock('../../../infrastructure/prisma-auth.repository', () => ({
  PrismaAuthRepository: class PrismaAuthRepository {},
}));

import { RpcException } from '@nestjs/microservices';
import { ForgotPasswordHandler } from './forgot-password.handler';
import { ForgotPasswordCommand } from './forgot-password.command';
import { PrismaAuthRepository } from '../../../infrastructure/prisma-auth.repository';
import { PasswordResetService } from '../../../infrastructure/security/password-reset.service';
import { NodemailerService } from '../../../infrastructure/email/nodemailer.service';
import { RecaptchaService } from '../../../infrastructure/security/recaptcha.service';

describe('ForgotPasswordHandler', () => {
  let handler: ForgotPasswordHandler;

  let authRepository: {
    findByEmail: jest.Mock;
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
    authRepository = {
      findByEmail: jest.fn().mockResolvedValue(user),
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
      authRepository as unknown as PrismaAuthRepository,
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

    expect(authRepository.findByEmail).toHaveBeenCalledWith(email);

    expect(passwordResetService.createTokenData).toHaveBeenCalled();

    expect(authRepository.createPasswordResetToken).toHaveBeenCalledWith({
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

    expect(authRepository.findByEmail).not.toHaveBeenCalled();
    expect(passwordResetService.createTokenData).not.toHaveBeenCalled();
    expect(nodemailerService.sendPasswordResetEmail).not.toHaveBeenCalled();
  });

  it('should not reveal whether user exists when email is not registered', async () => {
    authRepository.findByEmail.mockResolvedValue(null);

    await expect(
      handler.execute(
        new ForgotPasswordCommand(email, recaptchaToken),
      ),
    ).resolves.toBeUndefined();

    expect(passwordResetService.createTokenData).not.toHaveBeenCalled();
    expect(authRepository.createPasswordResetToken).not.toHaveBeenCalled();
    expect(nodemailerService.sendPasswordResetEmail).not.toHaveBeenCalled();
  });

  it('should create password reset token for the correct user', async () => {
    await handler.execute(
      new ForgotPasswordCommand(email, recaptchaToken),
    );

    expect(authRepository.createPasswordResetToken).toHaveBeenCalledWith(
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

    expect(authRepository.createPasswordResetToken).toHaveBeenCalled();
  });
});
