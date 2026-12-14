import type { DataSourceOptions } from 'typeorm';
import { ChatTopicEntity } from '../chat/chat-topic.entity.js';
import { ProductImageEntity } from '../products/product-image.entity.js';
import { ProductEntity } from '../products/product.entity.js';
import { InitialSchema1797142401771 } from './migrations/1797142401771-InitialSchema.js';

/** Entities are listed once here, so the Nest module and the TypeORM CLI see the same schema. */
export const ENTITIES = [ProductEntity, ProductImageEntity, ChatTopicEntity];

/**
 * Migrations in the order they run. Listed as classes rather than a file glob, so they load the same way
 * from `dist/`, from the TypeScript sources in tests, and inside Docker. Add each new migration here.
 */
export const MIGRATIONS = [InitialSchema1797142401771];

type DatabaseSettings = { url: string; ssl: boolean };

/** Options shared by `DatabaseModule` and `data-source.ts`. Schema changes go through migrations only. */
export const buildTypeOrmOptions = ({
  url,
  ssl,
}: DatabaseSettings): DataSourceOptions => ({
  type: 'postgres',
  url,
  ssl: ssl ? { rejectUnauthorized: true } : false,
  // gen_random_uuid() is built into PostgreSQL 13+, so no extension has to be installed.
  uuidExtension: 'pgcrypto',
  installExtensions: false,
  entities: ENTITIES,
  migrations: MIGRATIONS,
  synchronize: false,
});
