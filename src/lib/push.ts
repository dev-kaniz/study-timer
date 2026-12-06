import { supabase } from "./supabase";
const publicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY as string | undefined;
function decodeVapidKey(value: string): ArrayBuffer {
  const normalized = value.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - value.length % 4) % 4);
  const raw = atob(normalized);
  const bytes = new Uint8Array(raw.length);
  for (let index = 0; index < raw.length; index += 1) bytes[index] = raw.charCodeAt(index);
  return bytes.buffer;
}
export async function enablePushNotifications(userId: string): Promise<void> {
  if (!supabase) throw new Error("ক্লাউড সংযোগ পাওয়া যায়নি।");
  if (!("serviceWorker" in navigator) || !("PushManager" in window) || !("Notification" in window)) throw new Error("এই ব্রাউজারে push notification সমর্থিত নয়।");
  if (!publicKey) throw new Error("Push notification key এখনো কনফিগার করা হয়নি।");
  const permission = await Notification.requestPermission();
  if (permission !== "granted") throw new Error("নোটিফিকেশনের অনুমতি দেওয়া হয়নি।");
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: decodeVapidKey(publicKey) });
  const json = subscription.toJSON();
  const keys = json.keys;
  if (!subscription.endpoint || !keys?.p256dh || !keys.auth) throw new Error("ব্রাউজার subscription তৈরি করতে পারেনি।");
  const { error } = await supabase.from("ff_push_subscriptions").upsert({ user_id: userId, endpoint: subscription.endpoint, p256dh: keys.p256dh, auth: keys.auth }, { onConflict: "endpoint" });
  if (error) { await subscription.unsubscribe(); throw error; }
}
export async function disablePushNotifications(): Promise<void> {
  if (!supabase || !("serviceWorker" in navigator)) return;
  const registration = await navigator.serviceWorker.ready;
  const subscription = await registration.pushManager.getSubscription();
  if (!subscription) return;
  const endpoint = subscription.endpoint;
  await subscription.unsubscribe();
  const { error } = await supabase.from("ff_push_subscriptions").delete().eq("endpoint", endpoint);
  if (error) throw error;
}