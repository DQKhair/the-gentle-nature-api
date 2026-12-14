import type { ProductImageEntity } from './product-image.entity.js';
import type { ProductEntity } from './product.entity.js';
import { toAdminProductResponse, toProductResponse } from './product.mapper.js';

const toUrl = (key: string) => `/uploads/${key}`;

const image = (id: string, position: number, alt = ''): ProductImageEntity =>
  ({
    id,
    productId: 'p1',
    storageKey: `products/p1/${id}.webp`,
    alt,
    position,
  }) as ProductImageEntity;

const product = {
  id: 'p1',
  slug: 'dau-goi',
  name: 'Dầu gội',
  category: 'shampoo',
  price: 100000,
  oldPrice: null,
  badge: null,
  size: 'Chai 250ml',
  summary: 'Tóm tắt',
  description: 'Mô tả',
  benefits: [],
  ingredients: [],
  usage: [],
  cautions: [],
  suitableFor: null,
  origin: 'Việt Nam',
  inStock: true,
  variants: [],
  sortOrder: 10,
  images: [image('b', 1), image('a', 0, 'Mặt trước')],
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-02T00:00:00Z'),
  deletedAt: null,
} as ProductEntity;

describe('toProductResponse', () => {
  it('orders images by position, builds their URLs and fills missing alt text', () => {
    const response = toProductResponse(product, toUrl);
    expect(response.images).toEqual([
      { id: 'a', src: '/uploads/products/p1/a.webp', alt: 'Mặt trước' },
      { id: 'b', src: '/uploads/products/p1/b.webp', alt: 'Dầu gội - ảnh 2' },
    ]);
  });

  it('leaves out empty optional fields and internal columns', () => {
    const response = toProductResponse(product, toUrl);
    expect(response).not.toHaveProperty('oldPrice');
    expect(response).not.toHaveProperty('badge');
    expect(response).not.toHaveProperty('suitableFor');
    expect(response).not.toHaveProperty('sortOrder');
    expect(response).not.toHaveProperty('deletedAt');
    expect(response.origin).toBe('Việt Nam');
  });
});

describe('toAdminProductResponse', () => {
  it('adds ordering and timestamps', () => {
    const response = toAdminProductResponse(product, toUrl);
    expect(response.sortOrder).toBe(10);
    expect(response.deletedAt).toBeNull();
    expect(response.createdAt).toBe('2026-01-01T00:00:00.000Z');
  });
});
