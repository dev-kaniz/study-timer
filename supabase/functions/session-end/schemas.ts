import { z } from "npm:zod@3.24.2";
export const requestSchema = z.object({ sessionId: z.string().uuid(), focusSeconds: z.number().int().min(0).max(10800), completed: z.boolean() }).strict();