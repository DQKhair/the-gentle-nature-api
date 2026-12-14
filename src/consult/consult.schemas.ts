import { z } from 'zod';
import { normalizePhone } from './normalize-phone.js';

export const MAX_CONSULT_ITEMS = 10;
export const MAX_NAME_LENGTH = 60;

const consultItemSchema = z.strictObject({
  slug: z.string().trim().min(1).max(120),
  variantId: z.string().trim().min(1).max(60).optional(),
});

/**
 * Body of POST /consult. `website` is a honeypot: the real form sends it empty and bots fill it.
 * The phone is normalised to "0912345678".
 */
export const consultRequestSchema = z.strictObject({
  name: z.string().trim().min(1).max(MAX_NAME_LENGTH),
  phone: z
    .string()
    .max(30)
    .transform((value, context) => {
      const phone = normalizePhone(value);
      if (phone) return phone;
      context.addIssue({
        code: 'custom',
        message: 'Số điện thoại không hợp lệ',
      });
      return z.NEVER;
    }),
  items: z.array(consultItemSchema).min(1).max(MAX_CONSULT_ITEMS),
  consent: z.literal(true),
  website: z.string().max(500).optional(),
});

export type ConsultRequestDto = z.infer<typeof consultRequestSchema>;
