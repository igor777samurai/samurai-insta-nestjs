jest.mock('../../../infrastructure/prisma-auth.repository', () => ({
  PrismaAuthRepository: class PrismaAuthRepository {},
}));

import { BadRequestException } from '@nestjs/common';
import { ResetPasswordHandler } from './reset-password.handler';
import { ResetPasswordCommand } from './reset-password.command';
import { PrismaAuthRepository } from '../../../infrastructure/prisma-auth.repository';
import { TokenHashService } from '../../../infrastructure/security/token-hash.service';
import { PasswordHashService } from '../../../infrastructure/security/password-hash.service';

describe('ResetPasswordHandler', () => {
  let handler: ResetPasswordHandler;

  let authRepository: {
    resetPasswordWithToken: jest.Mock;
  };

  let tokenHashService: {
    hash: jest.Mock;
  };

  let passwordService: {
    hash: jest.Mock;
  };

  const token = 'test-reset-token';
  const tokenHash = 'hashed-reset-token';
  const newPassword = 'NewPassword123';
  const newPasswordHash = 'hashed-new-password';

  beforeEach(() => {
    authRepository = {
      resetPasswordWithToken: jest.fn(),
    };

    tokenHashService = {
      hash: jest.fn().mockReturnValue(tokenHash),
    };

    passwordService = {
      hash: jest.fn().mockResolvedValue(newPasswordHash),
    };

    handler = new ResetPasswordHandler(
      authRepository as unknown as PrismaAuthRepository,
      tokenHashService as unknown as TokenHashService,
      passwordService as unknown as PasswordHashService,
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should reset password with a valid token', async () => {
    authRepository.resetPasswordWithToken.mockResolvedValue(true);

    await expect(
      handler.execute(new ResetPasswordCommand(token, newPassword)),
    ).resolves.toBeUndefined();

    expect(tokenHashService.hash).toHaveBeenCalledWith(token);
    expect(passwordService.hash).toHaveBeenCalledWith(newPassword);
    expect(authRepository.resetPasswordWithToken).toHaveBeenCalledWith(
      tokenHash,
      newPasswordHash,
    );
  });

  it('should reject an invalid or expired reset token', async () => {
    authRepository.resetPasswordWithToken.mockResolvedValue(false);

    await expect(
      handler.execute(new ResetPasswordCommand(token, newPassword)),
    ).rejects.toThrow(BadRequestException);

    expect(authRepository.resetPasswordWithToken).toHaveBeenCalledWith(
      tokenHash,
      newPasswordHash,
    );
  });

  it('should propagate password hashing errors', async () => {
    const error = new Error('Password hashing failed');
    passwordService.hash.mockRejectedValue(error);

    await expect(
      handler.execute(new ResetPasswordCommand(token, newPassword)),
    ).rejects.toThrow('Password hashing failed');

    expect(authRepository.resetPasswordWithToken).not.toHaveBeenCalled();
  });
});