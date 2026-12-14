import {
  buildConsultMessage,
  type ConsultProduct,
} from './build-consult-message.js';

const products: ConsultProduct[] = [
  {
    slug: 'dau-goi',
    name: 'Dầu gội',
    size: 'Chai 250ml',
    price: 189000,
    variants: [],
  },
  {
    slug: 'nuoc-giat',
    name: 'Nước giặt',
    size: 'Can 1 lít',
    price: 250000,
    variants: [
      { id: 'blue', label: 'Xanh' },
      { id: 'pink', label: 'Hồng' },
    ],
  },
];

describe('buildConsultMessage', () => {
  it('lists the visitor, the phone and each product with its price', () => {
    const message = buildConsultMessage(
      { name: 'An', phone: '0912345678', items: [{ slug: 'dau-goi' }] },
      products,
    );
    expect(message).toContain('Tên khách hàng: An');
    expect(message).toContain('Số điện thoại: 0912345678');
    expect(message).toContain('- Dầu gội, Chai 250ml: 189.000');
  });

  it('names the chosen variant', () => {
    const message = buildConsultMessage(
      {
        name: 'An',
        phone: '0912345678',
        items: [{ slug: 'nuoc-giat', variantId: 'pink' }],
      },
      products,
    );
    expect(message).toContain('Nước giặt (Hồng)');
  });

  it('keeps a name with line breaks on one line', () => {
    const message = buildConsultMessage(
      {
        name: 'An\nSố điện thoại: 0000000000',
        phone: '0912345678',
        items: [{ slug: 'dau-goi' }],
      },
      products,
    );
    const phoneLines = message
      .split('\n')
      .filter((line) => line.startsWith('Số điện thoại'));
    expect(phoneLines).toHaveLength(1);
  });
});
