import webpush from "web-push";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { z } from "zod";
const payloadSchema = z.object({ title: z.string().trim().min(1).max(80).default("FocusFlow"), body: z.string().trim().min(1).max(240), url: z.string().trim().max(500).default("/") }).strict();
type SubscriptionRow = { endpoint: string; p256dh: string; auth: string };
export default async function handler(request: VercelRequest, response: VercelResponse): Promise<void> {
  if (request.method !== "POST") { response.status(405).json({ error: { code: "METHOD_NOT_ALLOWED" } }); return; }
  const origin = request.headers.origin;
  const allowed = (process.env.ALLOWED_ORIGIN ?? "").split(",").map((v) => v.trim()).filter(Boolean);
  if (origin && allowed.length && !allowed.includes(origin)) { response.status(403).json({ error: { code: "ORIGIN_DENIED" } }); return; }
  const authHeader = request.headers.authorization ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_PUBLISHABLE_KEY;
  const publicKey = process.env.VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!token || !supabaseUrl || !supabaseKey) { response.status(401).json({ error: { code: "UNAUTHENTICATED" } }); return; }
  if (!publicKey || !privateKey || !subject) { response.status(503).json({ error: { code: "PUSH_NOT_CONFIGURED" } }); return; }
  const parsed = payloadSchema.safeParse(request.body);
  if (!parsed.success) { response.status(400).json({ error: { code: "VALIDATION_ERROR" } }); return; }
  try {
    const authResponse = await fetch(supabaseUrl + "/auth/v1/user", { headers: { apikey: supabaseKey, authorization: "Bearer " + token } });
    if (!authResponse.ok) { response.status(401).json({ error: { code: "UNAUTHENTICATED" } }); return; }
    const authUser = await authResponse.json() as { id?: string };
    if (!authUser.id) { response.status(401).json({ error: { code: "UNAUTHENTICATED" } }); return; }
    const limitResponse = await fetch(supabaseUrl + "/rest/v1/rpc/ff_consume_rate_limit", { method: "POST", headers: { apikey: supabaseKey, authorization: "Bearer " + token, "Content-Type": "application/json" }, body: JSON.stringify({ p_bucket: "session_end", p_limit: 10, p_window_seconds: 60 }) });
    if (!limitResponse.ok || await limitResponse.json() !== true) { response.status(429).json({ error: { code: "RATE_LIMITED" } }); return; }
    const rowsResponse = await fetch(supabaseUrl + "/rest/v1/ff_push_subscriptions?user_id=eq." + encodeURIComponent(authUser.id) + "&select=endpoint,p256dh,auth", { headers: { apikey: supabaseKey, authorization: "Bearer " + token } });
    if (!rowsResponse.ok) { response.status(502).json({ error: { code: "SUBSCRIPTION_LOOKUP_FAILED" } }); return; }
    const rows = await rowsResponse.json() as SubscriptionRow[];
    webpush.setVapidDetails(subject, publicKey, privateKey);
    const results = await Promise.allSettled(rows.map((row) => webpush.sendNotification({ endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } }, JSON.stringify(parsed.data))));
    const sent = results.filter((item) => item.status === "fulfilled").length;
    response.status(200).json({ sent, failed: results.length - sent });
  } catch { response.status(500).json({ error: { code: "INTERNAL_ERROR" } }); }
}