import type { ConsultRequestDto } from './consult.schemas.js';

/** The product details the message needs. */
export type ConsultProduct = {
  slug: string;
  name: string;
  size: string;
  price: number;
  variants: { id: string; label: string }[];
};

const SHOP_NAME = 'Tiệm Mộc Lành';

const formatPrice = (value: number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(
    value,
  );

/** Visitor text goes into a plain-text message, so line breaks are flattened to keep the layout intact. */
const toSingleLine = (text: string) =>
  text.replaceAll('\r', ' ').replaceAll('\n', ' ');

/** Builds the plain-text message the shop receives for a consult request. */
export function buildConsultMessage(
  request: Pick<ConsultRequestDto, 'name' | 'phone' | 'items'>,
  products: ConsultProduct[],
): string {
  const lines = request.items.flatMap(({ slug, variantId }) => {
    const product = products.find((candidate) => candidate.slug === slug);
    if (!product) return [];
    const variant = product.variants.find(({ id }) => id === variantId);
    const variantText = variant ? ` (${variant.label})` : '';
    return [
      `- ${product.name}${variantText}, ${product.size}: ${formatPrice(product.price)}`,
    ];
  });

  return [
    `Bạn có 1 yêu cầu tư vấn mới từ website ${SHOP_NAME}:`,
    `Tên khách hàng: ${toSingleLine(request.name)}`,
    `Số điện thoại: ${request.phone}`,
    'Khách đã đồng ý Chính sách bảo mật: có',
    'Sản phẩm quan tâm:',
    ...lines,
  ].join('\n');
}
