import type { CategoryId } from './categories.js';
import type { ProductImageEntity } from './product-image.entity.js';
import type { ProductEntity } from './product.entity.js';
import type { Benefit, ProductVariant } from './product.types.js';

export type ProductImageResponse = { id: string; src: string; alt: string };

/** What the storefront receives for one product. Empty optional fields are left out. */
export type ProductResponse = {
  id: string;
  slug: string;
  name: string;
  category: CategoryId;
  price: number;
  oldPrice?: number;
  badge?: string;
  size: string;
  summary: string;
  description: string;
  benefits: Benefit[];
  ingredients: string[];
  usage: string[];
  cautions: string[];
  suitableFor?: string;
  origin?: string;
  inStock: boolean;
  /** Main photo first. */
  images: ProductImageResponse[];
  variants: ProductVariant[];
};

/** The admin also sees the ordering and whether the product is deleted. */
export type AdminProductResponse = ProductResponse & {
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
};

/** Builds the public URL of a stored file. */
export type MediaUrlBuilder = (storageKey: string) => string;

const byPosition = (a: ProductImageEntity, b: ProductImageEntity) =>
  a.position - b.position;

const toImageResponse = (
  image: ProductImageEntity,
  index: number,
  productName: string,
  toUrl: MediaUrlBuilder,
): ProductImageResponse => ({
  id: image.id,
  src: toUrl(image.storageKey),
  alt: image.alt || `${productName} - ảnh ${index + 1}`,
});

/** Maps a product with its images loaded. Never returns the entity itself. */
export function toProductResponse(
  product: ProductEntity,
  toUrl: MediaUrlBuilder,
): ProductResponse {
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    category: product.category,
    price: product.price,
    ...(product.oldPrice !== null && { oldPrice: product.oldPrice }),
    ...(product.badge && { badge: product.badge }),
    size: product.size,
    summary: product.summary,
    description: product.description,
    benefits: product.benefits,
    ingredients: product.ingredients,
    usage: product.usage,
    cautions: product.cautions,
    ...(product.suitableFor && { suitableFor: product.suitableFor }),
    ...(product.origin && { origin: product.origin }),
    inStock: product.inStock,
    images: [...(product.images ?? [])]
      .sort(byPosition)
      .map((image, index) =>
        toImageResponse(image, index, product.name, toUrl),
      ),
    variants: product.variants,
  };
}

export function toAdminProductResponse(
  product: ProductEntity,
  toUrl: MediaUrlBuilder,
): AdminProductResponse {
  return {
    ...toProductResponse(product, toUrl),
    sortOrder: product.sortOrder,
    createdAt: product.createdAt.toISOString(),
    updatedAt: product.updatedAt.toISOString(),
    deletedAt: product.deletedAt?.toISOString() ?? null,
  };
}
