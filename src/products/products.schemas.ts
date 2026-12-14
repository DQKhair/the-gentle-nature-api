import { z } from 'zod';
import { isSlug, SLUG_MESSAGE } from '../common/slug.js';
import { CATEGORY_IDS } from './categories.js';
import { VARIANT_TONES } from './product.types.js';

const MAX_LIST_ITEMS = 30;

const slugSchema = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .refine(isSlug, SLUG_MESSAGE);
const requiredText = (max: number) => z.string().trim().min(1).max(max);
/** Optional text: an empty string clears the field. */
const optionalText = (max: number) =>
  z.string().trim().max(max).nullable().optional();
const textList = z.array(requiredText(500)).max(MAX_LIST_ITEMS);
const price = z.number().int().positive().max(1_000_000_000);

const benefitSchema = z.strictObject({
  title: requiredText(120),
  text: z.string().trim().max(500),
});

const variantSchema = z.strictObject({
  id: z.string().trim().min(1).max(60).refine(isSlug, SLUG_MESSAGE),
  label: requiredText(60),
  tone: z.enum(VARIANT_TONES).optional(),
});

const uniqueVariantIds = (variants: { id: string }[]) =>
  new Set(variants.map(({ id }) => id)).size === variants.length;

const benefitList = z.array(benefitSchema).max(MAX_LIST_ITEMS);
const variantList = z
  .array(variantSchema)
  .max(MAX_LIST_ITEMS)
  .refine(uniqueVariantIds, 'Mã biến thể bị trùng');
const sortOrder = z.number().int().min(0).max(1_000_000);

/** Every editable field, without defaults. */
const productFields = {
  slug: slugSchema,
  name: requiredText(200),
  category: z.enum(CATEGORY_IDS),
  price,
  oldPrice: price.nullable().optional(),
  badge: optionalText(60),
  size: requiredText(120),
  summary: requiredText(1000),
  description: requiredText(5000),
  benefits: benefitList,
  ingredients: textList,
  usage: textList,
  cautions: textList,
  suitableFor: optionalText(1000),
  origin: optionalText(200),
  inStock: z.boolean(),
  variants: variantList,
  sortOrder,
};

const oldPriceAbovePrice = (product: {
  price?: number;
  oldPrice?: number | null;
}) =>
  product.oldPrice == null ||
  product.price === undefined ||
  product.oldPrice > product.price;

const OLD_PRICE_RULE = {
  message: 'Giá cũ phải lớn hơn giá bán',
  path: ['oldPrice'],
};

/** Body of POST /admin/products. Lists may be left out and start empty. */
export const createProductSchema = z
  .strictObject({
    ...productFields,
    benefits: benefitList.default([]),
    ingredients: textList.default([]),
    usage: textList.default([]),
    cautions: textList.default([]),
    inStock: z.boolean().default(true),
    variants: variantList.default([]),
    sortOrder: sortOrder.default(0),
  })
  .refine(oldPriceAbovePrice, OLD_PRICE_RULE);

export type CreateProductDto = z.infer<typeof createProductSchema>;

/**
 * Body of PATCH /admin/products/:id. Every field may be left out and no defaults apply,
 * so a missing list keeps its stored value instead of being emptied.
 */
export const updateProductSchema = z
  .strictObject(productFields)
  .partial()
  .refine(oldPriceAbovePrice, OLD_PRICE_RULE);

export type UpdateProductDto = z.infer<typeof updateProductSchema>;

/** Product and image ids are UUIDs. */
export const idSchema = z.uuid();

/** Body of PATCH /admin/products/:id/images/:imageId. */
export const updateProductImageSchema = z.strictObject({
  alt: z.string().trim().max(300),
});

export type UpdateProductImageDto = z.infer<typeof updateProductImageSchema>;

/** Body of PUT /admin/products/:id/images/order: every image id of the product, main photo first. */
export const reorderProductImagesSchema = z.strictObject({
  imageIds: z.array(z.uuid()).min(1).max(50),
});

export type ReorderProductImagesDto = z.infer<
  typeof reorderProductImagesSchema
>;
