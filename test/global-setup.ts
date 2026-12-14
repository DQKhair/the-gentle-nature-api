import { existsSync } from 'node:fs';
import { PasswordHasher } from '@nestjs/authentication';
import pg from 'pg';
import { TEST_ADMIN } from './test-admin.js';

/**
 * Prepares the environment of the e2e tests: a separate database next to the development one
 * (`<db>_test`, created when missing) and test credentials. Needs PostgreSQL running, for example
 * `docker compose up -d db`. TEST_DATABASE_URL overrides the derived URL.
 */
export default async function setup() {
  if (existsSync('.env')) process.loadEnvFile('.env');

  const testUrl = new URL(
    process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL ?? '',
  );
  if (!process.env.TEST_DATABASE_URL)
    testUrl.pathname = `${testUrl.pathname}_test`;
  const databaseName = testUrl.pathname.slice(1);

  const serverUrl = new URL(testUrl);
  serverUrl.pathname = '/postgres';
  const client = new pg.Client({ connectionString: serverUrl.toString() });
  await client.connect();
  try {
    const { rowCount } = await client.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [databaseName],
    );
    // Identifiers cannot be bound as parameters; the name comes from our own configuration.
    if (!rowCount)
      await client.query(
        `CREATE DATABASE "${databaseName.replaceAll('"', '""')}"`,
      );
  } finally {
    await client.end();
  }

  Object.assign(process.env, {
    NODE_ENV: 'test',
    DATABASE_URL: testUrl.toString(),
    DATABASE_SSL: 'false',
    JWT_SECRET: 'test-secret-that-is-long-enough-for-hs256',
    ADMIN_USERNAME: TEST_ADMIN.username,
    // A cheap hash keeps sign-in fast in tests; verify() reads the cost from the hash.
    ADMIN_PASSWORD_HASH: await new PasswordHasher({ logN: 10 }).hash(
      TEST_ADMIN.password,
    ),
    STORAGE_DRIVER: 'local',
    MEDIA_BASE_URL: '/uploads',
    CLIENT_IP_HEADER: '',
    CONSULT_CHANNEL: 'telegram',
    TELEGRAM_BOT_TOKEN: 'test-token',
    TELEGRAM_CHAT_ID: '12345',
  });
}
