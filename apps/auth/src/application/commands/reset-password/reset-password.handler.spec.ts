jest.mock(
  '../../../infrastructure/persistence/repositories/prisma-password-reset.repository',
  () => ({
    PrismaPasswordResetRepository: class PrismaPasswordResetRepository {},
  }),
);

import { BadRequestException } from '@nestjs/common';
import {
  ResetPasswordCommand,
  ResetPasswordHandler,
} from './reset-password.handler';
import { PrismaPasswordResetRepository } from '../../../infrastructure/persistence/repositories/prisma-password-reset.repository';
import { TokenHashService } from '../../../infrastructure/security/token-hash.service';
import { PasswordHashService } from '../../../infrastructure/security/password-hash.service';

describe('ResetPasswordHandler', () => {
  let handler: ResetPasswordHandler;

  let passwordResetRepository: {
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
    passwordResetRepository = {
      resetPasswordWithToken: jest.fn(),
    };

    tokenHashService = {
      hash: jest.fn().mockReturnValue(tokenHash),
    };

    passwordService = {
      hash: jest.fn().mockResolvedValue(newPasswordHash),
    };

    handler = new ResetPasswordHandler(
      passwordResetRepository as unknown as PrismaPasswordResetRepository,
      tokenHashService as unknown as TokenHashService,
      passwordService as unknown as PasswordHashService,
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should reset password with a valid token', async () => {
    passwordResetRepository.resetPasswordWithToken.mockResolvedValue(true);

    await expect(
      handler.execute(new ResetPasswordCommand(token, newPassword)),
    ).resolves.toBeUndefined();

    expect(tokenHashService.hash).toHaveBeenCalledWith(token);
    expect(passwordService.hash).toHaveBeenCalledWith(newPassword);

    expect(passwordResetRepository.resetPasswordWithToken).toHaveBeenCalledWith(
      tokenHash,
      newPasswordHash,
    );
  });

  it('should reject an invalid or expired reset token', async () => {
    passwordResetRepository.resetPasswordWithToken.mockResolvedValue(false);

    await expect(
      handler.execute(new ResetPasswordCommand(token, newPassword)),
    ).rejects.toThrow(BadRequestException);

    expect(passwordResetRepository.resetPasswordWithToken).toHaveBeenCalledWith(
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

    expect(
      passwordResetRepository.resetPasswordWithToken,
    ).not.toHaveBeenCalled();
  });
});
