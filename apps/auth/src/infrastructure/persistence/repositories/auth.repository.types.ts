export interface CreateAuthUserData {
  username: string;
  name: string;
  email: string;
  passwordHash: string | null;
}

export interface CreateRefreshTokenData {
  tokenHash: string;
  expiresAt: Date;
  userId: number;
  deviceId: number;
}

export interface CreateEmailVerificationTokenData {
  tokenHash: string;
  expiresAt: Date;
  userId: number;
}

export interface CreatePasswordResetTokenData {
  tokenHash: string;
  expiresAt: Date;
  userId: number;
}

export interface CreateOAuthUserData {
  provider: 'GOOGLE' | 'GITHUB';
  providerAccountId: string;
  email: string;
  name: string;
  avatarUrl?: string | null;
}

export interface UpdateProfileData {
  username: string;
  firstName: string;
  lastName: string;
  name: string;
  dateOfBirth: Date | null;
  countryId: number | null;
  cityId: number | null;
  bio: string | null;
}
