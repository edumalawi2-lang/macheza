import { z } from "zod";

export const signInSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6)
});

export const signUpSchema = signInSchema.extend({
  username: z
    .string()
    .min(3)
    .max(32)
    .regex(/^[a-zA-Z0-9_]+$/),
  name: z.string().trim().min(1).max(60)
});

export const messageSchema = z.object({
  conversation_id: z.string().uuid(),
  body: z.string().trim().min(1).max(4000),
  reply_to: z.string().uuid().nullable().optional()
});
