import {z} from "npm:zod@3.24.2";
export const requestSchema=z.object({confirm:z.literal(true)}).strict();