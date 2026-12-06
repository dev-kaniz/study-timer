export const config = { runtime: "edge" };
const allowedOrigins = (process.env.ALLOWED_ORIGIN ?? "").split(",").map((value) => value.trim()).filter(Boolean);
function cors(origin: string | null): HeadersInit {
  const permitted = origin && allowedOrigins.includes(origin) ? origin : allowedOrigins[0] ?? "null";
  return { "Access-Control-Allow-Origin": permitted, "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Allow-Headers": "Authorization, Content-Type", "Vary": "Origin", "Content-Type": "application/json", "Cache-Control": "no-store" };
}
export default async function handler(request: Request): Promise<Response> {
  const headers = cors(request.headers.get("origin"));
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (request.method !== "GET") return Response.json({ error: { code: "METHOD_NOT_ALLOWED", message: "GET required" } }, { status: 405, headers });
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_PUBLISHABLE_KEY;
  const youtubeConfigured = Boolean(process.env.YOUTUBE_API_KEY);
  let database = "unconfigured";
  if (url && key) {
    try {
      const response = await fetch(`${url}/rest/v1/`, { headers: { apikey: key } });
      database = response.ok || response.status === 404 ? "reachable" : "unhealthy";
    } catch { database = "unreachable"; }
  }
  const ready = database === "reachable";
  return Response.json({ status: ready ? "ok" : "degraded", dependencies: { supabase: database, youtubeApiKeyConfigured: youtubeConfigured }, timestamp: new Date().toISOString() }, { status: ready ? 200 : 503, headers });
}