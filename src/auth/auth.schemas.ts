import { z } from 'zod';

/** Body of POST /auth/token. */
export const signInSchema = z.strictObject({
  username: z.string().trim().min(1).max(100),
  password: z.string().min(1).max(200),
});

export type SignInDto = z.infer<typeof signInSchema>;
