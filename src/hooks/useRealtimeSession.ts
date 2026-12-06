import { useEffect, useRef, useState } from "react";
import { supabase } from "../lib/supabase";
export type TimerSyncState = { mode: "focus" | "break"; status: "idle" | "running" | "paused"; duration: number; remaining: number; subject: string };
type RemotePayload = { deviceId: string; state: TimerSyncState; updatedAt: string };
function isRemotePayload(value: unknown): value is RemotePayload {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  const state = record.state;
  if (typeof record.deviceId !== "string" || typeof record.updatedAt !== "string" || typeof state !== "object" || state === null) return false;
  const timer = state as Record<string, unknown>;
  return (timer.mode === "focus" || timer.mode === "break") &&
    (timer.status === "idle" || timer.status === "running" || timer.status === "paused") &&
    typeof timer.duration === "number" && typeof timer.remaining === "number" && typeof timer.subject === "string";
}
export function useRealtimeSession(userId: string | null, state: TimerSyncState, onRemote: (state: TimerSyncState) => void): { deviceCount: number } {
  const [deviceId] = useState(() => {
    try { const saved = localStorage.getItem("focusflow.device-id"); if (saved) return saved; const id = crypto.randomUUID(); localStorage.setItem("focusflow.device-id", id); return id; }
    catch { return crypto.randomUUID(); }
  });
  const [deviceCount, setDeviceCount] = useState(1);
  const callbackRef = useRef(onRemote);
  const channelRef = useRef<ReturnType<NonNullable<typeof supabase>["channel"]> | null>(null);
  const skipBroadcast = useRef(false);
  useEffect(() => { callbackRef.current = onRemote; }, [onRemote]);
  useEffect(() => {
    const client = supabase;
    if (!client || !userId) { channelRef.current = null; setDeviceCount(1); return; }
    const channel = client.channel("ff-user-" + userId, { config: { private: true, presence: { key: deviceId } } });
    channel.on("broadcast", { event: "timer-state" }, (message) => {
      if (!isRemotePayload(message.payload) || message.payload.deviceId === deviceId) return;
      skipBroadcast.current = true;
      callbackRef.current(message.payload.state);
    });
    channel.on("presence", { event: "sync" }, () => setDeviceCount(Object.keys(channel.presenceState()).length));
    channelRef.current = channel;
    void channel.subscribe(async (status) => {
      if (status === "SUBSCRIBED") await channel.track({ deviceId, connectedAt: new Date().toISOString() });
    });
    return () => { channelRef.current = null; void client.removeChannel(channel); };
  }, [userId, deviceId]);
  useEffect(() => {
    const channel = channelRef.current;
    if (!channel || !userId) return;
    if (skipBroadcast.current) { skipBroadcast.current = false; return; }
    void channel.send({ type: "broadcast", event: "timer-state", payload: { deviceId, state, updatedAt: new Date().toISOString() } });
  }, [userId, deviceId, state]);
  return { deviceCount };
}