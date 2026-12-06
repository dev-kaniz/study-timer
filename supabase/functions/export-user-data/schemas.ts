import {z} from "npm:zod@3.24.2";
export const requestSchema=z.object({format:z.enum(["json","csv"]).default("json")}).strict();