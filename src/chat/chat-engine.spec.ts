import { readFileSync } from 'node:fs';
import { buildReply, FALLBACK_TEXT, findBestTopic } from './chat-engine.js';
import type { ChatProductSource, ChatTopic } from './chat.types.js';

/** The seed data is the real starting content, so these tests also check that it still matches well. */
const readSeed = <T>(fileName: string): T =>
  JSON.parse(
    readFileSync(new URL(`../../seed/${fileName}`, import.meta.url), 'utf8'),
  ) as T;

const { topics } = readSeed<{ topics: ChatTopic[] }>('chat.json');
const { products } = readSeed<{ products: ChatProductSource[] }>(
  'products.json',
);

describe('findBestTopic', () => {
  it.each([
    ['Da mình bị mụn quá, dùng gì?', 'oily-acne-skin'],
    ['ship bao nhieu vay shop', 'shipping-fee'],
    ['Dầu gội nào cho tóc gàu?', 'gentle-shampoo'],
    ['kem chong nang nao tot', 'daily-sunscreen'],
    ['mẹ bầu dùng được không', 'pregnancy-children'],
    ['làm sao để đặt hàng', 'how-to-order'],
    ['bio clear lau inox được không', 'surface-cleaner-bio-clear'],
    ['rửa chén có hại da tay không', 'dish-soap-isure'],
    ['iwash giặt đồ em bé được không', 'laundry-iwash'],
    ['bị hôi miệng dùng gì', 'mouthwash-az-care'],
    ['mỏi vai gáy quá', 'massage-balm-papaky'],
    ['có bọt vệ sinh cho nam không', 'intimate-care-soothe'],
  ])('matches %s to %s', (message, topicId) => {
    expect(findBestTopic(message, topics)?.id).toBe(topicId);
  });
});

describe('buildReply', () => {
  it('answers a clicked suggestion with its products and leaves placeholders to the storefront', () => {
    const reply = buildReply({ topicId: 'shipping-fee' }, topics, products);
    expect(reply.text).toContain('{{freeShippingThreshold}}');
    expect(reply.cta).toBe('zalo');

    const acne = buildReply({ topicId: 'oily-acne-skin' }, topics, products);
    expect(acne.products.map((product) => product.slug)).toContain(
      'kem-mun-aori-bio-acne-spot-treatment',
    );
    expect(acne.products[0].image?.src).toBeTruthy();
    expect(
      acne.suggestions.some((suggestion) => suggestion.id === 'oily-acne-skin'),
    ).toBe(false);
  });

  it('offers the Zalo button in the contact answer without printing phone numbers', () => {
    const reply = buildReply({ topicId: 'talk-to-shop' }, topics, products);
    expect(reply.cta).toBe('zalo');
    const digits = Array.from(reply.text).filter((char) => char >= '0' && char <= '9');
    expect(digits.length).toBeLessThan(9);
  });

  it('falls back to products of a category named in the message', () => {
    const reply = buildReply(
      { message: 'cho mình xem sữa rửa mặt' },
      topics,
      products,
    );
    expect(reply.products.length).toBeGreaterThan(0);
    expect(reply.text).toContain('sữa rửa mặt');
  });

  it('apologises with a fanpage button when nothing matches', () => {
    const reply = buildReply({ message: 'xyz abc' }, topics, products);
    expect(reply.text).toBe(FALLBACK_TEXT);
    expect(reply.cta).toBe('fanpage');
    expect(buildReply({ topicId: 'unknown' }, topics, products).text).toBe(
      FALLBACK_TEXT,
    );
  });

  it('skips recommended products that are no longer in the catalog', () => {
    const topic: ChatTopic = {
      id: 'only-missing',
      question: 'Q',
      keywords: ['zzz'],
      answer: 'A',
      productSlugs: ['khong-con-ban'],
      featured: false,
    };
    expect(
      buildReply({ topicId: topic.id }, [topic], products).products,
    ).toEqual([]);
  });
});
