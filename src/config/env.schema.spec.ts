import { validateEnv } from './env.schema.js';

const validEnv = {
  DATABASE_URL: 'postgres://user:pass@localhost:5432/db',
  JWT_SECRET: 'x'.repeat(32),
  ADMIN_USERNAME: 'admin',
  ADMIN_PASSWORD_HASH: '$scrypt$ln=17,r=8,p=1$salt$hash',
};

describe('validateEnv', () => {
  it('applies defaults to a minimal environment', () => {
    const env = validateEnv(validEnv);
    expect(env.PORT).toBe(4000);
    expect(env.DATABASE_SSL).toBe(false);
    expect(env.ADMIN_TOKEN_TTL).toBe('8h');
    expect(env.STORAGE_DRIVER).toBe('local');
    expect(env.MEDIA_BASE_URL).toBe('/uploads');
    expect(env.CONSULT_CHANNEL).toBe('telegram');
  });

  it('treats blank values as unset', () => {
    const env = validateEnv({
      ...validEnv,
      PORT: '',
      TELEGRAM_BOT_TOKEN: '  ',
      CLIENT_IP_HEADER: '',
    });
    expect(env.PORT).toBe(4000);
    expect(env.TELEGRAM_BOT_TOKEN).toBeUndefined();
    expect(env.CLIENT_IP_HEADER).toBeUndefined();
  });

  it('lists every problem in one error', () => {
    const validate = () =>
      validateEnv({
        ...validEnv,
        JWT_SECRET: 'short',
        DATABASE_URL: 'mysql://x',
      });
    expect(validate).toThrow('JWT_SECRET');
    expect(validate).toThrow('DATABASE_URL');
  });

  it.each(['8h', '30m', '7d', '500ms'])(
    'accepts the token lifetime %s',
    (ttl) => {
      expect(
        validateEnv({ ...validEnv, ADMIN_TOKEN_TTL: ttl }).ADMIN_TOKEN_TTL,
      ).toBe(ttl);
    },
  );

  it.each(['8', 'h', '-1h', 'eight hours'])(
    'rejects the token lifetime %s',
    (ttl) => {
      expect(() => validateEnv({ ...validEnv, ADMIN_TOKEN_TTL: ttl })).toThrow(
        'ADMIN_TOKEN_TTL',
      );
    },
  );

  it('requires a bucket for the s3 driver', () => {
    expect(() => validateEnv({ ...validEnv, STORAGE_DRIVER: 's3' })).toThrow(
      'S3_BUCKET',
    );
  });
});
