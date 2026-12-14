const SLUG_CHARS = 'abcdefghijklmnopqrstuvwxyz0123456789-';

/** Lowercase letters, digits and inner dashes: "dau-goi-hoa-vuong". Used for slugs, variant ids and chat topic ids. */
export const isSlug = (value: string): boolean =>
  value.length > 0 &&
  !value.startsWith('-') &&
  !value.endsWith('-') &&
  Array.from(value).every((char) => SLUG_CHARS.includes(char));

export const SLUG_MESSAGE = 'chỉ được dùng a-z, 0-9 và dấu "-"';
