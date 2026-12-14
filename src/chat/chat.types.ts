import type { CategoryId } from '../products/categories.js';

/** Call to action shown under a reply. */
export const CHAT_CTAS = ['fanpage', 'zalo'] as const;

export type ChatCta = (typeof CHAT_CTAS)[number];

/** A topic as the matching engine sees it. */
export type ChatTopic = {
  id: string;
  question: string;
  keywords: string[];
  answer: string;
  productSlugs: string[];
  cta?: ChatCta;
  featured: boolean;
};

/** The part of a topic the browser needs to suggest questions while the visitor types. */
export type ChatSuggestion = Pick<
  ChatTopic,
  'id' | 'question' | 'keywords' | 'featured'
>;

/** The product details the engine needs to recommend a product. */
export type ChatProductSource = {
  slug: string;
  name: string;
  price: number;
  category: CategoryId;
  images: { src: string; alt: string }[];
};

export type ChatProduct = {
  slug: string;
  name: string;
  price: number;
  image?: { src: string; alt: string };
};

export type ChatReply = {
  topicId?: string;
  text: string;
  products: ChatProduct[];
  cta?: ChatCta;
  /** Follow-up questions offered under the reply. */
  suggestions: ChatSuggestion[];
};

/** Body of POST /chat: either a typed message or a clicked suggestion. */
export type ChatRequest = { message: string } | { topicId: string };
