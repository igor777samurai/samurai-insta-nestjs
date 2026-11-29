
import { Module } from '@nestjs/common';
import { OAuthCodeService } from './oauth-code.service';
import { redisProvider } from '../config/redis.provider';
import { PassportModule } from '@nestjs/passport';
import { GoogleStrategy } from './strategies/google.strategy';
import { GithubStrategy } from './strategies/github.strategy';

@Module({
  imports: [PassportModule],
  providers: [
    redisProvider,
    OAuthCodeService,
    GoogleStrategy,
    GithubStrategy,
  ],
  exports: [OAuthCodeService],
})
export class OAuthModule {}