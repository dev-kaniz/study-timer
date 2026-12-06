import { z } from "npm:zod@3.24.2";
export const requestSchema = z.object({ plannedSeconds: z.number().int().min(60).max(10800), subject: z.string().trim().max(80).default("") }).strict();