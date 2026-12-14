import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthenticationModule } from '@nestjs/authentication';
import { AuthModule } from './auth/auth.module.js';
import { ChatModule } from './chat/chat.module.js';
import { validateEnv, type Env } from './config/env.schema.js';
import { ConsultModule } from './consult/consult.module.js';
import { DatabaseModule } from './database/database.module.js';
import { HealthModule } from './health/health.module.js';
import { MediaModule } from './media/media.module.js';
import { ProductsModule } from './products/products.module.js';
import { RateLimitModule } from './rate-limit/rate-limit.module.js';

const TOKEN_ISSUER = 'the-gentle-nature-api';
const TOKEN_AUDIENCE = 'admin';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    // Global guard: every route needs an admin token unless it is marked @Public().
    AuthenticationModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        accessToken: {
          key: config.get('JWT_SECRET', { infer: true }),
          issuer: TOKEN_ISSUER,
          audience: TOKEN_AUDIENCE,
          ttl: config.get('ADMIN_TOKEN_TTL', { infer: true }),
        },
        // Admin tokens are short-lived and the admin signs in again, so no refresh-token store is needed.
        refreshToken: false,
      }),
    }),
    // After AuthenticationModule, so rate limits run after authentication.
    RateLimitModule,
    DatabaseModule,
    MediaModule,
    HealthModule,
    AuthModule,
    ProductsModule,
    ChatModule,
    ConsultModule,
  ],
})
export class AppModule {}
