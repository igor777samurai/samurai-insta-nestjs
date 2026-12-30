jest.mock(
  '../../../infrastructure/persistence/query-repositories/prisma-user.query-repository',
  () => ({
    PrismaUserQueryRepository: class PrismaUserQueryRepository {},
  }),
);

jest.mock(
  '../../../infrastructure/persistence/repositories/prisma-email-verification.repository',
  () => ({
    PrismaEmailVerificationRepository: class PrismaEmailVerificationRepository {},
  }),
);

import { RpcException } from '@nestjs/microservices';
import {
  RegisterUserCommand,
  RegisterUserHandler,
} from './register-user.handler';
import { PrismaUserQueryRepository } from '../../../infrastructure/persistence/query-repositories/prisma-user.query-repository';
import { PrismaEmailVerificationRepository } from '../../../infrastructure/persistence/repositories/prisma-email-verification.repository';
import { EmailVerificationService } from '../../../infrastructure/security/email-verification.service';
import { NodemailerService } from '../../../infrastructure/email/nodemailer.service';
import { PasswordHashService } from '../../../infrastructure/security/password-hash.service';

describe('RegisterUserHandler', () => {
  let handler: RegisterUserHandler;

  let userQueryRepository: {
    findByEmail: jest.Mock;
  };

  let emailVerificationRepository: {
    createUserWithEmailVerificationToken: jest.Mock;
  };

  let emailVerificationService: {
    createTokenData: jest.Mock;
  };

  let nodemailerService: {
    sendRegistrationEmail: jest.Mock;
  };

  let passwordHashService: {
    hash: jest.Mock;
  };

  const token = 'verification-token';
  const passwordHash = 'hashed-password';

  const tokenData = {
    tokenHash: 'hashed-verification-token',
    expiresAt: new Date(Date.now() + 60_000),
  };

  const createdUser = {
    id: 1,
    username: 'testuser',
    name: 'testuser',
    email: 'test@example.com',
    isEmailVerified: false,
  };

  const validData = {
    username: 'testuser',
    email: 'test@example.com',
    password: 'Password123',
    passwordConfirmation: 'Password123',
    acceptedTerms: true,
  };

  beforeEach(() => {
    userQueryRepository = {
      findByEmail: jest.fn().mockResolvedValue(null),
    };

    emailVerificationRepository = {
      createUserWithEmailVerificationToken: jest
        .fn()
        .mockResolvedValue(createdUser),
    };

    emailVerificationService = {
      createTokenData: jest.fn().mockReturnValue({
        token,
        tokenData,
      }),
    };

    nodemailerService = {
      sendRegistrationEmail: jest.fn().mockResolvedValue(undefined),
    };

    passwordHashService = {
      hash: jest.fn().mockResolvedValue(passwordHash),
    };

    handler = new RegisterUserHandler(
      userQueryRepository as unknown as PrismaUserQueryRepository,
      emailVerificationRepository as unknown as PrismaEmailVerificationRepository,
      emailVerificationService as unknown as EmailVerificationService,
      nodemailerService as unknown as NodemailerService,
      passwordHashService as unknown as PasswordHashService,
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should register a user successfully', async () => {
    await expect(
      handler.execute(new RegisterUserCommand(validData)),
    ).resolves.toEqual({
      id: createdUser.id,
      username: createdUser.username,
      name: createdUser.name,
      email: createdUser.email,
      isEmailVerified: false,
    });

    expect(userQueryRepository.findByEmail).toHaveBeenCalledWith(
      'test@example.com',
    );

    expect(passwordHashService.hash).toHaveBeenCalledWith('Password123');

    expect(emailVerificationService.createTokenData).toHaveBeenCalled();

    expect(
      emailVerificationRepository.createUserWithEmailVerificationToken,
    ).toHaveBeenCalledWith(
      {
        username: 'testuser',
        name: 'testuser',
        email: 'test@example.com',
        passwordHash,
      },
      tokenData,
    );

    expect(nodemailerService.sendRegistrationEmail).toHaveBeenCalledWith(
      createdUser.email,
      token,
    );
  });

  it('should reject when passwords do not match', async () => {
    await expect(
      handler.execute(
        new RegisterUserCommand({
          ...validData,
          passwordConfirmation: 'DifferentPassword',
        }),
      ),
    ).rejects.toThrow(RpcException);

    expect(userQueryRepository.findByEmail).not.toHaveBeenCalled();
    expect(passwordHashService.hash).not.toHaveBeenCalled();
  });

  it('should reject when terms are not accepted', async () => {
    await expect(
      handler.execute(
        new RegisterUserCommand({
          ...validData,
          acceptedTerms: false,
        }),
      ),
    ).rejects.toThrow(RpcException);

    expect(userQueryRepository.findByEmail).not.toHaveBeenCalled();
    expect(passwordHashService.hash).not.toHaveBeenCalled();
  });

  it('should reject when email is already registered', async () => {
    userQueryRepository.findByEmail.mockResolvedValue(createdUser);

    await expect(
      handler.execute(new RegisterUserCommand(validData)),
    ).rejects.toThrow(RpcException);

    expect(userQueryRepository.findByEmail).toHaveBeenCalledWith(
      validData.email,
    );

    expect(passwordHashService.hash).not.toHaveBeenCalled();

    expect(
      emailVerificationRepository.createUserWithEmailVerificationToken,
    ).not.toHaveBeenCalled();
  });

  it('should normalize email before checking for existing user', async () => {
    await handler.execute(
      new RegisterUserCommand({
        ...validData,
        email: '  TEST@EXAMPLE.COM  ',
      }),
    );

    expect(userQueryRepository.findByEmail).toHaveBeenCalledWith(
      'test@example.com',
    );
  });

  it('should trim username before creating user', async () => {
    await handler.execute(
      new RegisterUserCommand({
        ...validData,
        username: '  testuser  ',
      }),
    );

    expect(
      emailVerificationRepository.createUserWithEmailVerificationToken,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        username: 'testuser',
        name: 'testuser',
      }),
      tokenData,
    );
  });

  it('should not fail registration if sending verification email fails', async () => {
    const consoleErrorSpy = jest
      .spyOn(console, 'error')
      .mockImplementation(() => {});

    nodemailerService.sendRegistrationEmail.mockRejectedValue(
      new Error('SMTP connection failed'),
    );

    await expect(
      handler.execute(new RegisterUserCommand(validData)),
    ).resolves.toEqual({
      id: createdUser.id,
      username: createdUser.username,
      name: createdUser.name,
      email: createdUser.email,
      isEmailVerified: false,
    });

    expect(
      emailVerificationRepository.createUserWithEmailVerificationToken,
    ).toHaveBeenCalled();

    expect(consoleErrorSpy).toHaveBeenCalledWith(
      'Send registration email error:',
      expect.any(Error),
    );

    consoleErrorSpy.mockRestore();
  });

  it('should not send verification email before user is created', async () => {
    const callOrder: string[] = [];

    emailVerificationRepository.createUserWithEmailVerificationToken.mockImplementation(
      async () => {
        callOrder.push('createUser');
        return createdUser;
      },
    );

    nodemailerService.sendRegistrationEmail.mockImplementation(async () => {
      callOrder.push('sendEmail');
    });

    await handler.execute(new RegisterUserCommand(validData));

    expect(callOrder).toEqual(['createUser', 'sendEmail']);
  });
});
