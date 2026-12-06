import {z} from "npm:zod@3.24.2";
export const requestSchema=z.object({videoIds:z.array(z.string().regex(/^[A-Za-z0-9_-]{11}$/)).min(1).max(50)}).strict();