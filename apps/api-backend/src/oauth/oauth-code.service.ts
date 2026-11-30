
import { Inject, Injectable } from '@nestjs/common';
import { randomBytes } from 'crypto';
import Redis from 'ioredis';
import { REDIS_CLIENT } from '../config/redis.provider';

@Injectable()
export class OAuthCodeService {
  private readonly ttlSeconds = 60;
  private readonly keyPrefix = 'oauth:code:';

  constructor(
    @Inject(REDIS_CLIENT)
    private readonly redis: Redis,
  ) {}

  async create<T>(payload: T): Promise<string> {
    const code = randomBytes(32).toString('base64url');

    await this.redis.set(
      `${this.keyPrefix}${code}`,
      JSON.stringify(payload),
      'EX',
      this.ttlSeconds,
    );

    return code;
  }

  async consume<T>(code: string): Promise<T | null> {
    const key = `${this.keyPrefix}${code}`;
    const value = await this.redis.getdel(key);

    if (!value) {
      return null;
    }

    return JSON.parse(value) as T;
  }
}
