/**
 * Product categories. The ids are the contract with the storefront, which adds the display details
 * (colors, illustrations, blurbs). The names are used by the chat assistant to recognise a category in a question.
 */
export const CATEGORIES = [
  { id: 'shampoo', name: 'Dầu gội' },
  { id: 'body-wash', name: 'Sữa tắm' },
  { id: 'face-wash', name: 'Sữa rửa mặt' },
  { id: 'scrub', name: 'Tẩy tế bào chết' },
  { id: 'acne', name: 'Kem trị mụn' },
  { id: 'sunscreen', name: 'Chống nắng' },
  { id: 'intimate-care', name: 'Vệ sinh vùng kín' },
  { id: 'mouthwash', name: 'Nước súc miệng' },
  { id: 'massage-balm', name: 'Cao xoa bóp' },
  { id: 'laundry', name: 'Nước giặt' },
  { id: 'dish-soap', name: 'Nước rửa chén' },
  { id: 'surface-cleaner', name: 'Tẩy rửa đa năng' },
] as const;

export type CategoryId = (typeof CATEGORIES)[number]['id'];

export const CATEGORY_IDS = CATEGORIES.map((category) => category.id) as [
  CategoryId,
  ...CategoryId[],
];
