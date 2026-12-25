export interface OAuthLoginData {
  provider: 'GOOGLE' | 'GITHUB';
  providerAccountId: string;
  email: string;
  emailVerified: boolean;
  name: string;
  avatarUrl?: string | null;
  userAgent: string;
  ipAddress: string;
}

export class OAuthLoginCommand {
  constructor(public readonly data: OAuthLoginData) {}
}