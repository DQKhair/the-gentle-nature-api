import { z } from 'zod';
import { isSlug, SLUG_MESSAGE } from '../common/slug.js';
import { CHAT_CTAS } from './chat.types.js';

export const MAX_MESSAGE_LENGTH = 300;

export const topicIdSchema = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .refine(isSlug, SLUG_MESSAGE);

/** Body of POST /chat: a typed message or the id of a clicked suggestion. */
export const chatRequestSchema = z.union([
  z.strictObject({ topicId: topicIdSchema }),
  z.strictObject({ message: z.string().trim().min(1).max(MAX_MESSAGE_LENGTH) }),
]);

export type ChatRequestDto = z.infer<typeof chatRequestSchema>;

const MAX_LIST_ITEMS = 40;
const slugList = z.array(z.string().trim().min(1).max(120)).max(MAX_LIST_ITEMS);

const topicFields = {
  question: z.string().trim().min(1).max(300),
  keywords: z.array(z.string().trim().min(1).max(80)).max(MAX_LIST_ITEMS),
  answer: z.string().trim().min(1).max(3000),
  productSlugs: slugList,
  cta: z.enum(CHAT_CTAS).nullable(),
  featured: z.boolean(),
  sortOrder: z.number().int().min(0).max(1_000_000),
};

/** Body of POST /admin/chat-topics. */
export const createChatTopicSchema = z.strictObject({
  id: topicIdSchema,
  ...topicFields,
  keywords: topicFields.keywords.default([]),
  productSlugs: slugList.default([]),
  cta: topicFields.cta.default(null),
  featured: topicFields.featured.default(false),
  sortOrder: topicFields.sortOrder.default(0),
});

export type CreateChatTopicDto = z.infer<typeof createChatTopicSchema>;

/** Body of PATCH /admin/chat-topics/:id. The id itself cannot change. */
export const updateChatTopicSchema = z.strictObject(topicFields).partial();

export type UpdateChatTopicDto = z.infer<typeof updateChatTopicSchema>;
