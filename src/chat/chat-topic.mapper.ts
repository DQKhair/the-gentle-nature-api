import type { ChatTopicEntity } from './chat-topic.entity.js';
import type { ChatCta, ChatTopic } from './chat.types.js';

/** What the admin edits: the topic plus its ordering and timestamps. */
export type AdminChatTopicResponse = Omit<ChatTopic, 'cta'> & {
  cta: ChatCta | null;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export const toChatTopic = (entity: ChatTopicEntity): ChatTopic => ({
  id: entity.id,
  question: entity.question,
  keywords: entity.keywords,
  answer: entity.answer,
  productSlugs: entity.productSlugs,
  ...(entity.cta && { cta: entity.cta }),
  featured: entity.featured,
});

export const toAdminChatTopicResponse = (
  entity: ChatTopicEntity,
): AdminChatTopicResponse => ({
  ...toChatTopic(entity),
  cta: entity.cta,
  sortOrder: entity.sortOrder,
  createdAt: entity.createdAt.toISOString(),
  updatedAt: entity.updatedAt.toISOString(),
});
