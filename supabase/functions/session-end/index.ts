import { createClient } from "npm:@supabase/supabase-js@2.49.1";
import { requestSchema } from "./schemas.ts";
type ApiError = { error: { code: string; message: string } }; type SessionRow = { focus_seconds: number; ended_at: string | null; completed: boolean };
const allowedOrigins = (Deno.env.get("ALLOWED_ORIGIN") ?? "https://focusflow-ultra-studytube.vercel.app,https://focusflow-ultra-git-build-focusflow-v4-studytube.vercel.app,https://focusflow-ultra-cz6kmbbwj-studytube.vercel.app,https://focusflow-ultra-gfkgwovxq-studytube.vercel.app,http://localhost:5173").split(",").map((v) => v.trim());
function cors(origin: string | null): HeadersInit { return { "Access-Control-Allow-Origin": origin && allowedOrigins.includes(origin) ? origin : allowedOrigins[0], "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin", "Content-Type": "application/json" }; }
function error(status: number, code: string, message: string, headers: HeadersInit): Response { const body: ApiError = { error: { code, message } }; return new Response(JSON.stringify(body), { status, headers }); }
Deno.serve(async (request: Request): Promise<Response> => {
 const headers = cors(request.headers.get("origin"));
 if (request.method === "OPTIONS") return new Response("ok", { headers });
 if (request.method !== "POST") return error(405, "METHOD_NOT_ALLOWED", "POST required", headers);
 const authorization = request.headers.get("Authorization");
 const url = Deno.env.get("SUPABASE_URL");
 const anon = Deno.env.get("SUPABASE_ANON_KEY");
 if (!authorization || !url || !anon) return error(401, "UNAUTHENTICATED", "Valid Supabase session required", headers);
 try {
   const supabase = createClient(url, anon, { global: { headers: { Authorization: authorization } } });
   const { data: { user }, error: authError } = await supabase.auth.getUser();
   if (authError || !user) return error(401, "UNAUTHENTICATED", "Invalid Supabase session", headers);
   const parsed = requestSchema.safeParse(await request.json());
   if (!parsed.success) return error(400, "VALIDATION_ERROR", "Invalid request body", headers);
   const rate = await supabase.rpc("ff_consume_rate_limit", { p_bucket: "session_end", p_limit: 20, p_window_seconds: 60 });
   if (rate.error || rate.data !== true) return error(429, "RATE_LIMITED", "Too many requests", headers);
   
   const input = parsed.data as { sessionId: string; focusSeconds: number; completed: boolean };
   const patch: Partial<SessionRow> = { focus_seconds: input.focusSeconds, ended_at: new Date().toISOString(), completed: input.completed };
   const { data, error: updateError } = await supabase.from("ff_sessions").update(patch).eq("id", input.sessionId).eq("user_id", user.id).select("id,completed").maybeSingle();
   if (updateError || !data) return error(404, "SESSION_NOT_FOUND", "Session not found", headers);
   await supabase.channel("ff-user-" + user.id).send({ type: "broadcast", event: "session-ended", payload: { sessionId: data.id, completed: data.completed, endedAt: new Date().toISOString() } });
   console.log(JSON.stringify({ event: "session_end", requestId: crypto.randomUUID(), userId: user.id, sessionId: data.id }));
   return Response.json({ data: { sessionId: data.id, completed: data.completed } }, { status: 200, headers });
 } catch (cause) {
   console.error(JSON.stringify({ event: "session_end_error", message: cause instanceof Error ? cause.message : "unknown" }));
   return error(500, "INTERNAL_ERROR", "Unexpected server error", headers);
 }
});