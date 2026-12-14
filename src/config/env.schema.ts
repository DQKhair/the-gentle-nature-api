import { z } from 'zod';

/** Turns an unset or blank variable into `undefined`, so `.optional()` and `.default()` apply. */
const blankAsUndefined = (value: unknown) =>
  typeof value === 'string' && value.trim() === '' ? undefined : value;

const optionalText = z.preprocess(
  blankAsUndefined,
  z.string().trim().optional(),
);

const booleanFlag = z.preprocess(
  blankAsUndefined,
  z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
);

const DURATION_UNITS = ['ms', 's', 'm', 'h', 'd', 'w'] as const;
type Duration = `${number}${(typeof DURATION_UNITS)[number]}`;

/** "8h", "30m", "7d": a positive number followed by a unit. "ms" is checked before "s". */
const isDuration = (value: string): value is Duration => {
  const unit = DURATION_UNITS.find((candidate) => value.endsWith(candidate));
  if (!unit) return false;
  const amount = Number(value.slice(0, -unit.length));
  return value.length > unit.length && Number.isFinite(amount) && amount > 0;
};

const durationSchema = z
  .string()
  .trim()
  .refine(isDuration, 'Use a number and a unit, for example "8h" or "30m"')
  .transform((value) => value as Duration);

/**
 * Every environment variable the API reads, validated once at startup.
 * A missing or malformed value stops the app before it accepts a request.
 */
export const envSchema = z
  .object({
    NODE_ENV: z
      .enum(['development', 'production', 'test'])
      .default('development'),
    PORT: z.preprocess(
      blankAsUndefined,
      z.coerce.number().int().positive().default(4000),
    ),

    /** Express `trust proxy` value: "false", "true", a hop count or a list such as "loopback, uniquelocal". */
    TRUST_PROXY: z.preprocess(blankAsUndefined, z.string().default('false')),
    /** Header that carries the visitor's IP when a proxy sets it, for example "cf-connecting-ip" behind Cloudflare. */
    CLIENT_IP_HEADER: z.preprocess(
      blankAsUndefined,
      z.string().trim().toLowerCase().optional(),
    ),

    DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
    DATABASE_SSL: booleanFlag,

    /** Signs admin access tokens (HS256). At least 32 bytes: `openssl rand -base64 32`. */
    JWT_SECRET: z
      .string()
      .min(32, 'JWT_SECRET must have at least 32 characters'),
    ADMIN_TOKEN_TTL: z.preprocess(
      blankAsUndefined,
      durationSchema.default('8h'),
    ),
    ADMIN_USERNAME: z.string().trim().min(3),
    /** Output of `npm run hash-password`. The plain password is never stored. */
    ADMIN_PASSWORD_HASH: z.string().min(1),

    STORAGE_DRIVER: z.preprocess(
      blankAsUndefined,
      z.enum(['local', 's3']).default('local'),
    ),
    STORAGE_ROOT: z.preprocess(
      blankAsUndefined,
      z.string().default('storage/uploads'),
    ),
    /** Prefix put in front of every stored image key in API responses. */
    MEDIA_BASE_URL: z.preprocess(
      blankAsUndefined,
      z.string().default('/uploads'),
    ),
    S3_ENDPOINT: optionalText,
    S3_REGION: z.preprocess(blankAsUndefined, z.string().default('auto')),
    S3_BUCKET: optionalText,

    CONSULT_CHANNEL: z.preprocess(
      blankAsUndefined,
      z.enum(['telegram', 'zalo']).default('telegram'),
    ),
    TELEGRAM_BOT_TOKEN: optionalText,
    TELEGRAM_CHAT_ID: optionalText,
    ZALO_BOT_TOKEN: optionalText,
    ZALO_CHAT_ID: optionalText,
  })
  .refine((env) => env.STORAGE_DRIVER !== 's3' || Boolean(env.S3_BUCKET), {
    message: 'S3_BUCKET is required when STORAGE_DRIVER is s3',
    path: ['S3_BUCKET'],
  });

export type Env = z.infer<typeof envSchema>;

/** Used by ConfigModule: returns the parsed values or throws one error listing every problem. */
export function validateEnv(config: Record<string, unknown>): Env {
  const result = envSchema.safeParse(config);
  if (result.success) return result.data;
  const problems = result.error.issues.map(
    (issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`,
  );
  throw new Error(`Invalid environment variables:\n- ${problems.join('\n- ')}`);
}
