import { randomUUID } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DataSource } from 'typeorm';
import { AppModule } from '../app.module.js';
import { ChatTopicEntity } from '../chat/chat-topic.entity.js';
import type { ChatTopic } from '../chat/chat.types.js';
import { MediaService } from '../media/media.service.js';
import { ProductImageEntity } from '../products/product-image.entity.js';
import { ProductEntity } from '../products/product.entity.js';
import type { ProductResponse } from '../products/product.mapper.js';

/**
 * Imports the starting catalog from seed/ (the data the storefront used before the API existed).
 * Safe to run again: products whose slug exists, deleted ones included, and topics whose id exists are skipped.
 * Run with `npm run seed` after `npm run build`, or `docker compose run --rm api npm run seed`.
 */
const SEED_DIR = new URL('../../seed/', import.meta.url);
/** Leaves room to insert products between the seeded ones from the admin. */
const SORT_STEP = 10;

const CONTENT_TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.avif': 'image/avif',
};

/** A product as exported from the old spreadsheet. Its id is the old spreadsheet id; the database makes a new one. */
type SeedProduct = Omit<ProductResponse, 'images'> & {
  images: { src: string; alt: string }[];
};

const readJson = async <T>(fileName: string): Promise<T> =>
  JSON.parse(await readFile(new URL(fileName, SEED_DIR), 'utf8')) as T;

async function seedProducts(
  dataSource: DataSource,
  media: MediaService,
  logger: Logger,
) {
  const { products } = await readJson<{ products: SeedProduct[] }>(
    'products.json',
  );
  const productRepository = dataSource.getRepository(ProductEntity);
  const imageRepository = dataSource.getRepository(ProductImageEntity);

  for (const [index, product] of products.entries()) {
    const exists = await productRepository.exists({
      where: { slug: product.slug },
      withDeleted: true,
    });
    if (exists) continue;

    const { id: _spreadsheetId, images, ...fields } = product;
    const { identifiers } = await productRepository.insert({
      ...fields,
      oldPrice: fields.oldPrice ?? null,
      badge: fields.badge ?? null,
      suitableFor: fields.suitableFor ?? null,
      origin: fields.origin ?? null,
      sortOrder: index * SORT_STEP,
    });
    const productId = identifiers[0].id as string;

    for (const [position, image] of images.entries()) {
      const extension = extname(image.src).toLowerCase();
      // Seed files are already optimised (lossless PNG for the shop's own artwork), so they are stored as they are.
      const body = await readFile(new URL(image.src.slice(1), SEED_DIR));
      const storageKey = `products/${productId}/${randomUUID()}${extension}`;
      await media.storeFile(
        storageKey,
        body,
        CONTENT_TYPES[extension] ?? 'application/octet-stream',
      );
      await imageRepository.insert({
        productId,
        storageKey,
        alt: image.alt,
        position,
      });
    }
    logger.log(`Added product ${product.slug} with ${images.length} images`);
  }
}

async function seedChatTopics(dataSource: DataSource, logger: Logger) {
  const { topics } = await readJson<{ topics: ChatTopic[] }>('chat.json');
  const repository = dataSource.getRepository(ChatTopicEntity);
  for (const [index, topic] of topics.entries()) {
    if (await repository.existsBy({ id: topic.id })) continue;
    await repository.insert({
      ...topic,
      cta: topic.cta ?? null,
      sortOrder: index * SORT_STEP,
    });
    logger.log(`Added chat topic ${topic.id}`);
  }
}

const logger = new Logger('Seed');
const app = await NestFactory.createApplicationContext(AppModule, {
  logger: ['log', 'warn', 'error'],
});
try {
  const dataSource = app.get(DataSource);
  await seedProducts(dataSource, app.get(MediaService), logger);
  await seedChatTopics(dataSource, logger);
  logger.log('Seed finished');
} finally {
  await app.close();
}
