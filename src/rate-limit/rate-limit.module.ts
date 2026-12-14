import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import type { Request } from 'express';
import type { Env } from '../config/env.schema.js';

const DEFAULT_LIMIT = { ttl: 60_000, limit: 120 };

/**
 * Per-client request limits (routes tighten them with `@Throttle()`). Counts live in memory, which fits one instance.
 * Imported after AuthenticationModule, so its guard runs after authentication.
 */
@Module({
  imports: [
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => {
        const clientIpHeader = config.get('CLIENT_IP_HEADER', { infer: true });
        return {
          throttlers: [DEFAULT_LIMIT],
          getTracker: (req: Record<string, unknown>) => {
            const request = req as unknown as Request;
            const forwarded = clientIpHeader
              ? request.headers[clientIpHeader]
              : undefined;
            return (
              (typeof forwarded === 'string' && forwarded) ||
              request.ip ||
              'unknown'
            );
          },
        };
      },
    }),
  ],
  providers: [
    ThrottlerGuard,
    { provide: APP_GUARD, useExisting: ThrottlerGuard },
  ],
})
export class RateLimitModule {}
