import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import type { Env } from '../config/env.schema.js';
import { buildTypeOrmOptions } from './typeorm-options.js';

/**
 * PostgreSQL connection. Pending migrations run at startup, which is safe because the API runs as one instance.
 * With several instances, run `npm run migration:run` as a release step instead.
 */
@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        ...buildTypeOrmOptions({
          url: config.get('DATABASE_URL', { infer: true }),
          ssl: config.get('DATABASE_SSL', { infer: true }),
        }),
        migrationsRun: true,
      }),
    }),
  ],
})
export class DatabaseModule {}
