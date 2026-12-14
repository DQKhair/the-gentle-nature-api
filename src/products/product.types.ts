/** Colors a variant button can take on the storefront. Variants without a tone use the default style. */
export const VARIANT_TONES = ['blue', 'pink'] as const;

export type VariantTone = (typeof VARIANT_TONES)[number];

export type Benefit = { title: string; text: string };

/** A choice the buyer makes for the same product and price, for example a color or men/women. */
export type ProductVariant = { id: string; label: string; tone?: VariantTone };
