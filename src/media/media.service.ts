import { randomUUID } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDisk, StorageDisk } from '@nestjs/storage';
import type { Env } from '../config/env.schema.js';
import { processProductImage } from './image-processor.js';
import { IMMUTABLE_CACHE_CONTROL, MEDIA_DISK } from './media.constants.js';

/** Stores and removes media files, and builds the URLs the storefront uses for them. */
@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);
  private readonly baseUrl: string;

  constructor(
    @InjectDisk(MEDIA_DISK) private readonly disk: StorageDisk,
    config: ConfigService<Env, true>,
  ) {
    const baseUrl = config.get('MEDIA_BASE_URL', { infer: true });
    this.baseUrl = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  }

  /** The URL of a stored file, for example "/uploads/products/<id>/<uuid>.webp". */
  url = (key: string) => `${this.baseUrl}/${key}`;

  /** Validates and re-encodes an uploaded photo, then stores it under `folder`. Returns its key. */
  async storeImage(folder: string, upload: Buffer): Promise<string> {
    const image = await processProductImage(upload);
    const key = `${folder}/${randomUUID()}${image.extension}`;
    await this.disk.put(key, image.body, {
      contentType: image.contentType,
      cacheControl: IMMUTABLE_CACHE_CONTROL,
    });
    return key;
  }

  /** Stores a file as it is, for imports of files that are already optimised. */
  async storeFile(
    key: string,
    body: Buffer,
    contentType: string,
  ): Promise<void> {
    await this.disk.put(key, body, {
      contentType,
      cacheControl: IMMUTABLE_CACHE_CONTROL,
    });
  }

  /**
   * Removes files after their database rows are gone. A failure only leaves an unused file behind,
   * so it is logged instead of failing the request that already succeeded.
   */
  async deleteQuietly(keys: string[]): Promise<void> {
    if (!keys.length) return;
    try {
      await this.disk.delete(keys);
    } catch (error) {
      this.logger.warn('Could not delete media files', { keys, error });
    }
  }
}
