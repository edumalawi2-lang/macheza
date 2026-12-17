import { z } from "zod";

export const signInSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3)
    .max(32)
    .regex(/^[a-z0-9_]+$/),
  password: z.string().min(6)
});

export const signUpSchema = signInSchema.extend({
  email: z
    .string()
    .trim()
    .email()
    .optional()
    .or(z.literal(""))
});

export const messageSchema = z.object({
  conversation_id: z.string().uuid(),
  body: z.string().trim().min(1).max(4000),
  reply_to: z.string().uuid().nullable().optional()
});
