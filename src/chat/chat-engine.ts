import { CATEGORIES } from '../products/categories.js';
import type {
  ChatProduct,
  ChatProductSource,
  ChatReply,
  ChatRequest,
  ChatSuggestion,
  ChatTopic,
} from './chat.types.js';
import { containsPhrase, normalizeText } from './normalize-text.js';

const MAX_FOLLOW_UPS = 3;
const MAX_PRODUCTS = 4;

export const FALLBACK_TEXT =
  'Xin lỗi bạn, hiện tại hệ thống chưa tìm thấy thông tin phù hợp với câu hỏi này. Bạn thử chọn một câu gợi ý bên dưới hoặc nhắn Zalo hoặc Fanpage để tiệm hỗ trợ trực tiếp nhé.';

export const toSuggestion = ({
  id,
  question,
  keywords,
  featured,
}: ChatTopic): ChatSuggestion => ({
  id,
  question,
  keywords,
  featured,
});

const toChatProduct = (product: ChatProductSource): ChatProduct => ({
  slug: product.slug,
  name: product.name,
  price: product.price,
  ...(product.images[0] && { image: product.images[0] }),
});

/** Products in the order of `slugs`. Unknown slugs are skipped. */
const pickBySlug = (products: ChatProductSource[], slugs: string[]) =>
  slugs
    .map((slug) => products.find((product) => product.slug === slug))
    .filter((product): product is ChatProductSource => product !== undefined);

/** Each keyword found in the message adds its word count, so specific phrases win over single words. */
export function scoreTopic(
  normalizedMessage: string,
  topic: Pick<ChatTopic, 'keywords'>,
): number {
  return topic.keywords.reduce((score, keyword) => {
    const phrase = normalizeText(keyword);
    return containsPhrase(normalizedMessage, phrase)
      ? score + phrase.split(' ').length
      : score;
  }, 0);
}

/** The highest scoring topic, or undefined when no keyword matches. Ties keep the topic order. */
export function findBestTopic(
  message: string,
  topics: ChatTopic[],
): ChatTopic | undefined {
  const normalized = normalizeText(message);
  let best: ChatTopic | undefined;
  let bestScore = 0;
  for (const topic of topics) {
    const score = scoreTopic(normalized, topic);
    if (score > bestScore) {
      best = topic;
      bestScore = score;
    }
  }
  return best;
}

const followUps = (topics: ChatTopic[], currentId?: string) =>
  topics
    .filter((topic) => topic.featured && topic.id !== currentId)
    .slice(0, MAX_FOLLOW_UPS)
    .map(toSuggestion);

function replyFromTopic(
  topic: ChatTopic,
  topics: ChatTopic[],
  products: ChatProductSource[],
): ChatReply {
  return {
    topicId: topic.id,
    text: topic.answer,
    products: pickBySlug(products, topic.productSlugs)
      .slice(0, MAX_PRODUCTS)
      .map(toChatProduct),
    ...(topic.cta && { cta: topic.cta }),
    suggestions: followUps(topics, topic.id),
  };
}

function replyFromCategory(
  message: string,
  topics: ChatTopic[],
  products: ChatProductSource[],
): ChatReply | undefined {
  const normalized = normalizeText(message);
  const category = CATEGORIES.find((candidate) =>
    containsPhrase(normalized, normalizeText(candidate.name)),
  );
  if (!category) return undefined;
  const matches = products.filter(
    (product) => product.category === category.id,
  );
  if (!matches.length) return undefined;
  return {
    text: `Đây là sản phẩm ${category.name.toLowerCase()} đang có ở tiệm:`,
    products: matches.slice(0, MAX_PRODUCTS).map(toChatProduct),
    suggestions: followUps(topics),
  };
}

const fallbackReply = (topics: ChatTopic[]): ChatReply => ({
  text: FALLBACK_TEXT,
  products: [],
  cta: 'fanpage',
  suggestions: followUps(topics),
});

/**
 * Builds the answer for a clicked suggestion or a typed message, only from prepared topics and the catalog.
 * Nothing matches: an apology and the fanpage, never a guess.
 */
export function buildReply(
  request: ChatRequest,
  topics: ChatTopic[],
  products: ChatProductSource[],
): ChatReply {
  if ('topicId' in request) {
    const topic = topics.find((candidate) => candidate.id === request.topicId);
    return topic
      ? replyFromTopic(topic, topics, products)
      : fallbackReply(topics);
  }
  const topic = findBestTopic(request.message, topics);
  if (topic) return replyFromTopic(topic, topics, products);
  return (
    replyFromCategory(request.message, topics, products) ??
    fallbackReply(topics)
  );
}
