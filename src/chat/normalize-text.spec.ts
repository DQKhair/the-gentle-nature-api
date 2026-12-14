import { containsPhrase, normalizeText } from './normalize-text.js';

describe('normalizeText', () => {
  it('removes Vietnamese accents, lowercases and maps đ to d', () => {
    expect(normalizeText('Sữa Rửa Mặt')).toBe('sua rua mat');
    expect(normalizeText('Đặt hàng')).toBe('dat hang');
  });

  it('turns punctuation into spaces and collapses whitespace', () => {
    expect(normalizeText('  Phí ship???  bao nhiêu,  shop ơi! ')).toBe(
      'phi ship bao nhieu shop oi',
    );
  });
});

describe('containsPhrase', () => {
  it('matches whole words only', () => {
    expect(containsPhrase('kem chong nang cho da', 'chong nang')).toBe(true);
    expect(containsPhrase('dau goi', 'goi')).toBe(true);
    expect(containsPhrase('mua sam', 'mu')).toBe(false);
    expect(containsPhrase('abc', '')).toBe(false);
  });
});
