import type { NestExpressApplication } from '@nestjs/platform-express';
import { InMemoryDisk, STORAGE_MODULE_OPTIONS } from '@nestjs/storage';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard } from '@nestjs/throttler';
import sharp from 'sharp';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { buildTypeOrmOptions } from '../src/database/typeorm-options.js';
import { MEDIA_DISK } from '../src/media/media.constants.js';
import { TEST_ADMIN } from './test-admin.js';

const newProduct = {
  slug: 'dau-goi-thu',
  name: 'Dầu gội thử',
  category: 'shampoo',
  price: 189000,
  size: 'Chai 250ml',
  summary: 'Dầu gội dịu nhẹ cho da đầu nhạy cảm.',
  description: 'Mô tả đầy đủ của dầu gội thử.',
  variants: [
    { id: 'men', label: 'Nam', tone: 'blue' },
    { id: 'women', label: 'Nữ' },
  ],
};

const makePng = (color: string) =>
  sharp({ create: { width: 40, height: 30, channels: 3, background: color } })
    .png()
    .toBuffer();

/** Empties the test database, so the app's startup migrations build the schema from scratch. */
async function resetDatabase() {
  const dataSource = new DataSource(
    buildTypeOrmOptions({ url: process.env.DATABASE_URL ?? '', ssl: false }),
  );
  await dataSource.initialize();
  await dataSource.dropDatabase();
  await dataSource.destroy();
}

describe('The Gentle Nature API (e2e)', () => {
  let app: NestExpressApplication;
  let http: App;
  let token: string;
  let productId: string;
  const media = new InMemoryDisk();
  const fetchMock = vi.fn();

  const admin = () => ({ Authorization: `Bearer ${token}` });

  beforeAll(async () => {
    await resetDatabase();
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(STORAGE_MODULE_OPTIONS)
      .useValue({ default: MEDIA_DISK, disks: { [MEDIA_DISK]: media } })
      // Rate limits are per client and every test request comes from the same address.
      .overrideProvider(ThrottlerGuard)
      .useValue({ canActivate: () => true })
      .compile();
    app = moduleRef.createNestApplication<NestExpressApplication>();
    configureApp(app);
    await app.init();
    http = app.getHttpServer();
  });

  afterAll(async () => {
    vi.unstubAllGlobals();
    await app?.close();
  });

  describe('health', () => {
    it('answers the liveness and readiness probes', async () => {
      await request(http).get('/health').expect(200);
      const ready = await request(http).get('/ready').expect(200);
      expect(ready.body.info.database.status).toBe('up');
    });
  });

  describe('admin sign-in', () => {
    it('refuses admin routes without a token', async () => {
      await request(http).get('/api/admin/products').expect(401);
      await request(http).get('/api/auth/me').expect(401);
    });

    it('refuses a wrong password and an unknown user the same way', async () => {
      const wrong = await request(http)
        .post('/api/auth/token')
        .send({ username: TEST_ADMIN.username, password: 'wrong-password' })
        .expect(401);
      const unknown = await request(http)
        .post('/api/auth/token')
        .send({ username: 'someone', password: TEST_ADMIN.password })
        .expect(401);
      expect(unknown.body).toEqual(wrong.body);
    });

    it('issues a token that opens the admin routes', async () => {
      const response = await request(http)
        .post('/api/auth/token')
        .send(TEST_ADMIN)
        .expect(200);
      expect(response.body.expiresIn).toBeGreaterThan(0);
      expect(response.body).not.toHaveProperty('refreshToken');
      token = response.body.accessToken;
      const me = await request(http)
        .get('/api/auth/me')
        .set(admin())
        .expect(200);
      expect(me.body).toEqual({ admin: { username: TEST_ADMIN.username } });
    });
  });

  describe('admin products', () => {
    it('creates a product with defaults for the lists', async () => {
      const response = await request(http)
        .post('/api/admin/products')
        .set(admin())
        .send(newProduct)
        .expect(201);
      productId = response.body.product.id;
      expect(response.body.product).toMatchObject({
        slug: newProduct.slug,
        inStock: true,
        benefits: [],
        images: [],
        deletedAt: null,
      });
    });

    it('refuses a duplicate slug with 409 and invalid fields with 400', async () => {
      await request(http)
        .post('/api/admin/products')
        .set(admin())
        .send(newProduct)
        .expect(409);
      await request(http)
        .post('/api/admin/products')
        .set(admin())
        .send({ ...newProduct, slug: 'Có Dấu' })
        .expect(400);
      await request(http)
        .post('/api/admin/products')
        .set(admin())
        .send({ ...newProduct, slug: 'khac', category: 'unknown' })
        .expect(400);
      await request(http)
        .post('/api/admin/products')
        .set(admin())
        .send({ ...newProduct, slug: 'khac', isAdmin: true })
        .expect(400);
    });

    it('updates only the fields sent, and checks the old price against the stored price', async () => {
      const response = await request(http)
        .patch(`/api/admin/products/${productId}`)
        .set(admin())
        .send({ oldPrice: 250000, badge: 'Mới', ingredients: ['Bồ kết'] })
        .expect(200);
      expect(response.body.product).toMatchObject({
        oldPrice: 250000,
        badge: 'Mới',
        ingredients: ['Bồ kết'],
        variants: newProduct.variants,
      });
      await request(http)
        .patch(`/api/admin/products/${productId}`)
        .set(admin())
        .send({ oldPrice: 100000 })
        .expect(400);
      const cleared = await request(http)
        .patch(`/api/admin/products/${productId}`)
        .set(admin())
        .send({ badge: '' })
        .expect(200);
      expect(cleared.body.product).not.toHaveProperty('badge');
    });

    it('answers 404 for an unknown product and 400 for a malformed id', async () => {
      await request(http)
        .patch('/api/admin/products/00000000-0000-4000-8000-000000000000')
        .set(admin())
        .send({ name: 'X' })
        .expect(404);
      await request(http)
        .get('/api/admin/products/not-a-uuid')
        .set(admin())
        .expect(400);
    });
  });

  describe('product images', () => {
    let imageIds: string[];

    it('stores uploads as WebP and lists them after the existing photos', async () => {
      const response = await request(http)
        .post(`/api/admin/products/${productId}/images`)
        .set(admin())
        .attach('images', await makePng('#ff0000'), 'red.png')
        .attach('images', await makePng('#00ff00'), 'green.png')
        .expect(201);
      const { images } = response.body.product;
      expect(images).toHaveLength(2);
      for (const image of images) {
        expect(image.src.startsWith(`/uploads/products/${productId}/`)).toBe(
          true,
        );
        expect(image.src.endsWith('.webp')).toBe(true);
      }
      expect(media.keys()).toHaveLength(2);
      imageIds = images.map((image: { id: string }) => image.id);
    });

    it('serves a stored photo with a long cache lifetime', async () => {
      const [key] = media.keys();
      const response = await request(http).get(`/uploads/${key}`).expect(200);
      expect(response.headers['content-type']).toBe('image/webp');
      expect(response.headers['cache-control']).toContain('immutable');
    });

    it('refuses a file that is not an image', async () => {
      await request(http)
        .post(`/api/admin/products/${productId}/images`)
        .set(admin())
        .attach('images', Buffer.from('<html></html>'), 'photo.png')
        .expect(415);
      expect(media.keys()).toHaveLength(2);
    });

    it('reorders photos only with the complete list of ids', async () => {
      const reversed = [...imageIds].reverse();
      const response = await request(http)
        .put(`/api/admin/products/${productId}/images/order`)
        .set(admin())
        .send({ imageIds: reversed })
        .expect(200);
      expect(
        response.body.product.images.map((image: { id: string }) => image.id),
      ).toEqual(reversed);
      await request(http)
        .put(`/api/admin/products/${productId}/images/order`)
        .set(admin())
        .send({ imageIds: [imageIds[0]] })
        .expect(400);
    });

    it('updates the alt text and removes a photo with its file', async () => {
      const [first, second] = imageIds;
      const updated = await request(http)
        .patch(`/api/admin/products/${productId}/images/${first}`)
        .set(admin())
        .send({ alt: 'Mặt trước chai' })
        .expect(200);
      expect(
        updated.body.product.images.find(
          (image: { id: string }) => image.id === first,
        ).alt,
      ).toBe('Mặt trước chai');
      const removed = await request(http)
        .delete(`/api/admin/products/${productId}/images/${second}`)
        .set(admin())
        .expect(200);
      expect(removed.body.product.images).toHaveLength(1);
      expect(media.keys()).toHaveLength(1);
    });
  });

  describe('public catalog', () => {
    it('lists products and finds one by slug', async () => {
      const list = await request(http).get('/api/products').expect(200);
      expect(
        list.body.products.map((product: { slug: string }) => product.slug),
      ).toContain(newProduct.slug);
      const one = await request(http)
        .get(`/api/products/${newProduct.slug}`)
        .expect(200);
      expect(one.body.product.id).toBe(productId);
      expect(one.body.product).not.toHaveProperty('sortOrder');
      await request(http).get('/api/products/khong-co').expect(404);
    });
  });

  describe('chat', () => {
    it('only lets a topic recommend products that exist', async () => {
      await request(http)
        .post('/api/admin/chat-topics')
        .set(admin())
        .send({
          id: 'bad-topic',
          question: 'Q?',
          answer: 'A',
          productSlugs: ['khong-co'],
        })
        .expect(400);
    });

    it('answers a typed message and a clicked suggestion from the topics', async () => {
      await request(http)
        .post('/api/admin/chat-topics')
        .set(admin())
        .send({
          id: 'gentle-shampoo',
          question: 'Dầu gội nào dịu nhẹ?',
          keywords: ['dầu gội', 'gàu'],
          answer: 'Bạn thử Dầu gội thử nhé.',
          productSlugs: [newProduct.slug],
          featured: true,
        })
        .expect(201);

      const suggestions = await request(http)
        .get('/api/chat/suggestions')
        .expect(200);
      expect(suggestions.body.suggestions).toEqual([
        expect.objectContaining({ id: 'gentle-shampoo', featured: true }),
      ]);

      const typed = await request(http)
        .post('/api/chat')
        .send({ message: 'tóc bị gàu' })
        .expect(200);
      expect(typed.body.reply.topicId).toBe('gentle-shampoo');
      expect(typed.body.reply.products[0].slug).toBe(newProduct.slug);

      const clicked = await request(http)
        .post('/api/chat')
        .send({ topicId: 'gentle-shampoo' })
        .expect(200);
      expect(clicked.body.reply.text).toBe('Bạn thử Dầu gội thử nhé.');
    });

    it('apologises when nothing matches and refuses malformed bodies', async () => {
      const reply = await request(http)
        .post('/api/chat')
        .send({ message: 'giá vàng' })
        .expect(200);
      expect(reply.body.reply.cta).toBe('fanpage');
      await request(http).post('/api/chat').send({ message: '' }).expect(400);
      await request(http)
        .post('/api/chat')
        .send({ message: 'a'.repeat(301) })
        .expect(400);
    });
  });

  describe('consult', () => {
    const validBody = {
      name: 'An',
      phone: '0912 345 678',
      items: [{ slug: newProduct.slug, variantId: 'women' }],
      consent: true,
      website: '',
    };

    beforeEach(() => {
      fetchMock
        .mockReset()
        .mockResolvedValue(new Response('{}', { status: 200 }));
      vi.stubGlobal('fetch', fetchMock);
    });

    it('sends the product, the variant and the phone to Telegram', async () => {
      const response = await request(http)
        .post('/api/consult')
        .send(validBody)
        .expect(200);
      expect(response.body).toEqual({ status: 'sent' });
      const [url, init] = fetchMock.mock.calls[0];
      expect(url).toBe('https://api.telegram.org/bottest-token/sendMessage');
      const sent = JSON.parse(init.body);
      expect(sent.chat_id).toBe('12345');
      expect(sent.text).toContain('Dầu gội thử (Nữ)');
      expect(sent.text).toContain('0912345678');
    });

    it('sends nothing for a filled honeypot but answers as if it worked', async () => {
      await request(http)
        .post('/api/consult')
        .send({ ...validBody, website: 'http://spam' })
        .expect(200);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('refuses a bad phone, missing consent and unknown products', async () => {
      await request(http)
        .post('/api/consult')
        .send({ ...validBody, phone: '123' })
        .expect(400);
      await request(http)
        .post('/api/consult')
        .send({ ...validBody, consent: false })
        .expect(400);
      await request(http)
        .post('/api/consult')
        .send({ ...validBody, items: [{ slug: 'khong-co' }] })
        .expect(400);
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('answers 502 when Telegram fails', async () => {
      fetchMock.mockResolvedValue(new Response('{}', { status: 500 }));
      await request(http).post('/api/consult').send(validBody).expect(502);
    });
  });

  describe('deleting and restoring', () => {
    it('hides a deleted product from the storefront and keeps it for the admin', async () => {
      await request(http)
        .delete(`/api/admin/products/${productId}`)
        .set(admin())
        .expect(204);
      await request(http).get(`/api/products/${newProduct.slug}`).expect(404);
      const list = await request(http)
        .get('/api/admin/products')
        .set(admin())
        .expect(200);
      const deleted = list.body.products.find(
        (product: { id: string }) => product.id === productId,
      );
      expect(deleted.deletedAt).not.toBeNull();
    });

    it('lets the slug be reused while deleted, and refuses to restore over it', async () => {
      const other = await request(http)
        .post('/api/admin/products')
        .set(admin())
        .send(newProduct)
        .expect(201);
      await request(http)
        .post(`/api/admin/products/${productId}/restore`)
        .set(admin())
        .expect(409);
      await request(http)
        .delete(`/api/admin/products/${other.body.product.id}`)
        .set(admin())
        .expect(204);
      const restored = await request(http)
        .post(`/api/admin/products/${productId}/restore`)
        .set(admin())
        .expect(200);
      expect(restored.body.product.deletedAt).toBeNull();
      await request(http).get(`/api/products/${newProduct.slug}`).expect(200);
    });
  });
});
