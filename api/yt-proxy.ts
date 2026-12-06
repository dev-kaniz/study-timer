import { z } from "zod";
export const config = { runtime: "edge" };
const schema = z.object({
  resource: z.enum(["playlistItems", "videos", "search"]),
  id: z.string().trim().min(1).max(500).optional(),
  q: z.string().trim().min(1).max(120).optional(),
  pageToken: z.string().trim().max(500).optional(),
  maxResults: z.coerce.number().int().min(1).max(50).default(20)
}).strict();
const allowedOrigins = (process.env.ALLOWED_ORIGIN ?? "").split(",").map((value) => value.trim()).filter(Boolean);
function headers(origin: string | null): HeadersInit {
  const permitted = origin && allowedOrigins.includes(origin) ? origin : allowedOrigins[0] ?? "null";
  return { "Access-Control-Allow-Origin": permitted, "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Allow-Headers": "Authorization, Content-Type", "Vary": "Origin", "Content-Type": "application/json", "Cache-Control": "private, max-age=60" };
}
function fail(status: number, code: string, message: string, h: HeadersInit): Response {
  return Response.json({ error: { code, message } }, { status, headers: h });
}
export default async function handler(request: Request): Promise<Response> {
  const h = headers(request.headers.get("origin"));
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: h });
  if (request.method !== "GET") return fail(405, "METHOD_NOT_ALLOWED", "GET required", h);
  const origin = request.headers.get("origin");
  if (origin && allowedOrigins.length > 0 && !allowedOrigins.includes(origin)) return fail(403, "ORIGIN_DENIED", "Origin not allowed", h);
  const auth = request.headers.get("authorization") ?? "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token) return fail(401, "UNAUTHENTICATED", "A valid Supabase session is required", h);
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_PUBLISHABLE_KEY;
  const youtubeKey = process.env.YOUTUBE_API_KEY;
  if (!supabaseUrl || !supabaseKey || !youtubeKey) return fail(503, "NOT_CONFIGURED", "Server integration is not configured", h);
  try {
    const authResponse = await fetch(`${supabaseUrl}/auth/v1/user`, { headers: { apikey: supabaseKey, authorization: `Bearer ${token}` } });
    if (!authResponse.ok) return fail(401, "UNAUTHENTICATED", "Supabase session is invalid", h);
    const params = schema.safeParse(Object.fromEntries(new URL(request.url).searchParams.entries()));
    if (!params.success) return fail(400, "VALIDATION_ERROR", "Invalid YouTube query parameters", h);
    const rateResponse = await fetch(`${supabaseUrl}/rest/v1/rpc/ff_consume_rate_limit`, {
      method: "POST",
      headers: { apikey: supabaseKey, authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ p_bucket: "youtube", p_limit: 10, p_window_seconds: 60 })
    });
    if (!rateResponse.ok) return fail(503, "RATE_LIMIT_UNAVAILABLE", "Rate limiter is unavailable", h);
    const allowed: unknown = await rateResponse.json();
    if (allowed !== true) return fail(429, "RATE_LIMITED", "YouTube request limit reached; try again shortly", h);
    const input = params.data;
    const query = new URLSearchParams({ key: youtubeKey, part: input.resource === "playlistItems" ? "snippet,contentDetails" : input.resource === "videos" ? "snippet,contentDetails,statistics" : "snippet", maxResults: String(input.resource === "search" ? Math.min(input.maxResults, 20) : input.maxResults) });
    if (input.pageToken) query.set("pageToken", input.pageToken);
    if (input.resource === "playlistItems" || input.resource === "videos") {
      if (!input.id) return fail(400, "VALIDATION_ERROR", "id is required for this resource", h);
      query.set(input.resource === "playlistItems" ? "playlistId" : "id", input.id);
    } else {
      if (!input.q) return fail(400, "VALIDATION_ERROR", "q is required for search", h);
      query.set("q", input.q); query.set("type", "video");
    }
    const upstream = await fetch(`https://www.googleapis.com/youtube/v3/${input.resource}?${query.toString()}`);
    const body: unknown = await upstream.json();
    if (!upstream.ok) return fail(upstream.status === 403 ? 429 : 502, "UPSTREAM_ERROR", "YouTube API request failed", h);
    return Response.json(body, { status: 200, headers: h });
  } catch {
    return fail(500, "INTERNAL_ERROR", "Unexpected server error", h);
  }
}