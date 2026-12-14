import { ConfigService } from '@nestjs/config';
import { LocalDisk, S3Disk, type StorageModuleOptions } from '@nestjs/storage';
import type { Env } from '../config/env.schema.js';
import { MEDIA_DISK } from './media.constants.js';

/**
 * Local folder by default (a Docker volume when self-hosting), or an S3-compatible bucket such as
 * Cloudflare R2 with STORAGE_DRIVER=s3. S3 credentials come from AWS_ACCESS_KEY_ID and AWS_SECRET_ACCESS_KEY.
 */
export function createStorageOptions(
  config: ConfigService<Env, true>,
): StorageModuleOptions {
  const disk =
    config.get('STORAGE_DRIVER', { infer: true }) === 's3'
      ? new S3Disk({
          bucket: config.get('S3_BUCKET', { infer: true }) ?? '',
          endpoint: config.get('S3_ENDPOINT', { infer: true }),
          region: config.get('S3_REGION', { infer: true }),
        })
      : new LocalDisk({ root: config.get('STORAGE_ROOT', { infer: true }) });
  return { default: MEDIA_DISK, disks: { [MEDIA_DISK]: disk } };
}
