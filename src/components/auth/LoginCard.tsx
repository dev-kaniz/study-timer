import { useState } from "react";
import { supabase } from "../../lib/supabase";
type Props = { onClose: () => void };
export default function LoginCard({ onClose }: Props) {
  const [email,setEmail]=useState("");
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState("");
  async function sendMagicLink() {
    if (!supabase) { setMessage("ক্লাউড লগইন এখনো কনফিগার করা হয়নি। অতিথি মোড ব্যবহার করো।"); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setMessage("সঠিক ইমেইল ঠিকানা দাও।"); return; }
    setBusy(true); setMessage("");
    try {
      const {error}=await supabase.auth.signInWithOtp({email:email.trim(),options:{emailRedirectTo:window.location.origin,data:{app:"focusflow"}}});
      if(error) throw error;
      setMessage("ইমেইলে লগইন লিংক পাঠানো হয়েছে। ইনবক্স দেখো।");
    } catch(error) { setMessage(error instanceof Error?error.message:"লগইন করা যায়নি। আবার চেষ্টা করো।"); }
    finally { setBusy(false); }
  }
  async function googleLogin() {
    if (!supabase) { setMessage("ক্লাউড লগইন এখনো কনফিগার করা হয়নি।"); return; }
    setBusy(true); setMessage("");
    try {
      const {error}=await supabase.auth.signInWithOAuth({provider:"google",options:{redirectTo:window.location.origin}});
      if(error) throw error;
    } catch(error) { setMessage(error instanceof Error?error.message:"Google লগইন শুরু করা যায়নি।"); setBusy(false); }
  }
  return <div className="modal-backdrop" role="presentation" onMouseDown={e=>{if(e.target===e.currentTarget)onClose()}}>
    <section className="login-modal" role="dialog" aria-modal="true" aria-labelledby="login-title">
      <button className="modal-close" onClick={onClose} aria-label="বন্ধ করো">×</button>
      <span className="eyebrow">FOCUSFLOW ACCOUNT</span>
      <h2 id="login-title">তোমার পড়ার অগ্রগতি সিঙ্ক করো</h2>
      <p>অ্যাকাউন্টে সাইন ইন করলে একাধিক ডিভাইসে সেশন ও সেটিংস পাওয়া যাবে।</p>
      <button className="google-button" disabled={busy} onClick={()=>void googleLogin()}>Google দিয়ে চালিয়ে যাও</button>
      <div className="or-divider"><span>অথবা ইমেইল</span></div>
      <label htmlFor="login-email">ইমেইল ঠিকানা</label>
      <input id="login-email" type="email" autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/>
      <button className="primary login-submit" disabled={busy} onClick={()=>void sendMagicLink()}>{busy?"অপেক্ষা করো…":"ম্যাজিক লিংক পাঠাও"}</button>
      {message&&<p className="login-message" role="status">{message}</p>}
      <button className="guest-button" onClick={onClose}>এখন অতিথি হিসেবে চালিয়ে যাই</button>
    </section>
  </div>;
}