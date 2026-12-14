import { DataSource } from 'typeorm';
import { validateEnv } from '../config/env.schema.js';
import { buildTypeOrmOptions } from './typeorm-options.js';

/**
 * Data source for the TypeORM CLI (`npm run migration:*`). It reads the same variables as the app;
 * run it with `node --env-file=.env` or with the variables exported in the shell.
 */
const env = validateEnv(process.env);

export default new DataSource(
  buildTypeOrmOptions({ url: env.DATABASE_URL, ssl: env.DATABASE_SSL }),
);
