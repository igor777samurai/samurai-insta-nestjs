
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, Profile } from 'passport-github2';

interface GitHubEmail {
  email: string;
  primary: boolean;
  verified: boolean;
  visibility: string | null;
}

@Injectable()
export class GithubStrategy extends PassportStrategy(Strategy, 'github') {
  constructor(configService: ConfigService) {
    super({
      clientID: configService.getOrThrow<string>('GITHUB_CLIENT_ID'),
      clientSecret: configService.getOrThrow<string>('GITHUB_CLIENT_SECRET'),
      callbackURL: configService.getOrThrow<string>('GITHUB_CALLBACK_URL'),
      scope: ['user:email'],
    });
  }

  async validate(
    accessToken: string,
    refreshToken: string,
    profile: Profile,
  ) {
    const response = await fetch('https://api.github.com/user/emails', {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
        'User-Agent': 'Samurai-Insta',
      },
    });

    if (!response.ok) {
      throw new UnauthorizedException(
        'Failed to retrieve email from GitHub.',
      );
    }

    const emails = (await response.json()) as GitHubEmail[];

    const primaryEmail = emails.find(
      (item) => item.primary && item.verified,
    );

    if (!primaryEmail) {
      throw new UnauthorizedException(
        'GitHub account must have a verified primary email address.',
      );
    }

    return {
      provider: 'GITHUB' as const,
      providerAccountId: profile.id,
      email: primaryEmail.email.toLowerCase(),
      emailVerified: true,
      name:
        profile.displayName ||
        profile.username ||
        primaryEmail.email.split('@')[0],
      avatarUrl: profile.photos?.[0]?.value ?? null,
    };
  }
}
