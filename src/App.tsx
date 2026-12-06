import { useEffect, useMemo, useRef, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, Coffee, Moon, Pause, Play, RotateCcw, Sparkles, Sun, UserRound } from "lucide-react";
import { supabase } from "./lib/supabase";
import LoginCard from "./components/auth/LoginCard";
import { enablePushNotifications } from "./lib/push";
import StudyPlayer from "./components/player/StudyPlayer";
import StatsPanel from "./components/stats/StatsPanel";
import { useRealtimeSession } from "./hooks/useRealtimeSession";
type Mode = "focus" | "break";
type Status = "idle" | "running" | "paused";
const storageKey = "focusflow.timer.v4";
type Saved = { mode?: Mode; duration?: number; left?: number; subject?: string };
export default function App() {
  const [mode,setMode]=useState<Mode>("focus");
  const [status,setStatus]=useState<Status>("idle");
  const [duration,setDuration]=useState(1500);
  const [left,setLeft]=useState(1500);
  const [subject,setSubject]=useState("");
  const [customMinutes,setCustomMinutes]=useState("25");
  const [customSeconds,setCustomSeconds]=useState("00");
  const [dark,setDark]=useState(true);
  const [toast,setToast]=useState("");
  const [user,setUser]=useState<User|null>(null);
  const [showLogin,setShowLogin]=useState(false);
  const [sessionId,setSessionId]=useState<string|null>(null);
  const completionHandled=useRef(false);
  const timerSyncState=useMemo(()=>({mode,status,duration,remaining:left,subject}),[mode,status,duration,left,subject]);
  const {deviceCount}=useRealtimeSession(user?.id??null,timerSyncState,(remote)=>{
    setMode(remote.mode);setStatus(remote.status);setDuration(remote.duration);setLeft(remote.remaining);setSubject(remote.subject);
  });
  useEffect(()=>{
    try { const raw=localStorage.getItem(storageKey); if(raw){const s=JSON.parse(raw) as Saved;if(s.mode)setMode(s.mode);if(typeof s.duration==="number"&&s.duration>0)setDuration(s.duration);if(typeof s.left==="number"&&s.left>=0)setLeft(s.left);if(typeof s.subject==="string")setSubject(s.subject);} } catch { /* storage unavailable */ }
  },[]);
  useEffect(()=>{try{localStorage.setItem(storageKey,JSON.stringify({mode,duration,left,subject} satisfies Saved));}catch{/* storage unavailable */}},[mode,duration,left,subject]);
  useEffect(()=>{
    if(!supabase)return;
    void supabase.auth.getUser().then(({data})=>setUser(data.user));
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>setUser(session?.user??null));
    return ()=>subscription.unsubscribe();
  },[]);
  useEffect(()=>{
    if(!supabase||!user)return;
    const metadata=user.user_metadata;
    const displayName=typeof metadata.full_name==="string"?metadata.full_name:typeof metadata.name==="string"?metadata.name:"";
    const avatarUrl=typeof metadata.avatar_url==="string"?metadata.avatar_url:null;
    void supabase.from("ff_profiles").upsert({id:user.id,display_name:displayName,avatar_url:avatarUrl,locale:"bn"},{onConflict:"id"});
    void supabase.from("ff_settings").upsert({user_id:user.id},{onConflict:"user_id"});
  },[user?.id]);
  useEffect(()=>{
    if(status!=="running")return;
    const id=window.setInterval(()=>setLeft(value=>Math.max(0,value-1)),1000);
    return ()=>window.clearInterval(id);
  },[status]);
  useEffect(()=>{
    if(status!=="running"||left!==0||completionHandled.current)return;
    completionHandled.current=true;
    setStatus("idle");
    if(mode==="focus"){
      setToast("দারুণ! ফোকাস সেশন শেষ হয়েছে। ৫ মিনিট বিরতি নাও।");
      try{const audio=new AudioContext();const oscillator=audio.createOscillator();const gain=audio.createGain();oscillator.type="sine";oscillator.frequency.value=880;gain.gain.setValueAtTime(0.12,audio.currentTime);gain.gain.exponentialRampToValueAtTime(0.001,audio.currentTime+0.35);oscillator.connect(gain);gain.connect(audio.destination);oscillator.start();oscillator.stop(audio.currentTime+0.35);void audio.close();}catch{/* audio unavailable */}
      if(supabase&&user){
        if(sessionId){
          void supabase.functions.invoke("session-end",{body:{sessionId,focusSeconds:duration,completed:true}}).then(({error})=>{if(error)setToast("সেশন শেষ হয়েছে, তবে ক্লাউড সিঙ্কে সমস্যা হয়েছে।");});
        }
        setSessionId(null);
        void supabase.auth.getSession().then(({data})=>{const accessToken=data.session?.access_token;if(!accessToken)return;return fetch("/api/push/send",{method:"POST",headers:{"Content-Type":"application/json",Authorization:"Bearer "+accessToken},body:JSON.stringify({title:"FocusFlow",body:"তোমার ফোকাস সেশন শেষ হয়েছে। ৫ মিনিট বিরতি নাও।",url:"/"})});}).catch(()=>{/* push is optional; session remains saved */});
      }
      setMode("break");setDuration(300);setLeft(300);
    } else {
      setToast("বিরতি শেষ। আবার মনোযোগে ফিরি!");
      setMode("focus");setDuration(1500);setLeft(1500);
    }
  },[left,status,mode,duration,subject,user,sessionId]);
  useEffect(()=>{
    if(status!=="running")return;
    let active=true;let lock:{release:()=>Promise<void>}|null=null;
    const api=(navigator as Navigator & {wakeLock?:{request:(type:"screen")=>Promise<{release:()=>Promise<void>}>}}).wakeLock;
    if(api)void api.request("screen").then(value=>{if(active)lock=value;else void value.release();}).catch(()=>{/* wake lock unsupported or denied */});
    return()=>{active=false;if(lock)void lock.release();};
  },[status]);
  useEffect(()=>{
    const handler=(event:KeyboardEvent)=>{
      const target=event.target;
      if(target instanceof HTMLElement&&(["INPUT","TEXTAREA","SELECT"].includes(target.tagName)||target.isContentEditable))return;
      if(event.code==="Space"){event.preventDefault();toggle();}
      else if(event.key.toLowerCase()==="r")reset();
      else if(event.key==="1")choose(15);
      else if(event.key==="2")choose(25);
      else if(event.key==="3")choose(45);
      else if(event.key==="4")choose(60);
    };
    window.addEventListener("keydown",handler);
    return()=>window.removeEventListener("keydown",handler);
  },[status,duration,mode,user]);
  useEffect(()=>{if(!toast)return;const id=window.setTimeout(()=>setToast(""),5000);return()=>window.clearTimeout(id)},[toast]);
  const progress=duration>0?1-left/duration:0;
  const format=(seconds:number)=>`${String(Math.floor(seconds/60)).padStart(2,"0")}:${String(seconds%60).padStart(2,"0")}`;
  function choose(minutes:number){const seconds=Math.min(10800,Math.max(60,Math.round(minutes*60)));completionHandled.current=false;setDuration(seconds);setLeft(seconds);setStatus("idle");}
  async function toggle(){
    if(status==="running"){setStatus("paused");return;}
    if(status==="idle"&&mode==="focus"&&supabase&&user){
      const {data,error}=await supabase.functions.invoke("session-start",{body:{plannedSeconds:duration,subject}});
      if(error){setToast("ক্লাউড সেশন শুরু হয়নি; লোকাল টাইমার চালু থাকছে।");}
      else if(data&&typeof data.sessionId==="string"){setSessionId(data.sessionId);}
    }
    completionHandled.current=false;setStatus("running");
  }
  function reset(){completionHandled.current=false;setLeft(duration);setStatus("idle");}
  async function signOut(){if(!supabase)return;const {error}=await supabase.auth.signOut();if(error)setToast("সাইন আউট করা যায়নি। আবার চেষ্টা করো।");}
  async function enableNotifications(){if(!user){setShowLogin(true);return;}try{await enablePushNotifications(user.id);setToast("নোটিফিকেশন চালু হয়েছে।");}catch(error){setToast(error instanceof Error?error.message:"নোটিফিকেশন চালু করা যায়নি।");}}
  return <main className={dark?"app dark":"app light"}>
    <div className="glow glow-a"/><div className="glow glow-b"/>
    <header><a className="brand" href="/" aria-label="FocusFlow home"><span className="brand-icon"><Sparkles size={19}/></span>FocusFlow <b>ULTRA</b></a>
      <div className="right"><span className="guest">● {user?user.email??"সাইন ইন করা হয়েছে":"অতিথি মোড · অফলাইনেও চলে"}</span>
      {user?<button className="account-button" onClick={()=>void signOut()} aria-label="সাইন আউট"><UserRound size={17}/> বের হও</button>:<button className="account-button" onClick={()=>setShowLogin(true)}><UserRound size={17}/> সাইন ইন</button>}
      <button className="icon" aria-label="থিম পরিবর্তন" onClick={()=>setDark(v=>!v)}>{dark?<Sun size={18}/>:<Moon size={18}/>}</button></div>
    </header>
    <section className="intro"><span className="eyebrow">✦ YOUR PERSONAL STUDY SPACE</span><h1>নিজের ছন্দে পড়ো,<br/>মনোযোগ ধরে রাখো</h1><p>আজকের ছোট্ট অগ্রগতিই আগামীকালের বড় সাফল্য।</p></section>
    <section className="layout"><article className="timer glass">
      <div className="switch"><button className={mode==="focus"?"chosen":""} onClick={()=>{setMode("focus");choose(25)}}><BookOpen size={15}/> ফোকাস</button><button className={mode==="break"?"chosen":""} onClick={()=>{setMode("break");choose(5)}}><Coffee size={15}/> বিরতি</button></div>
      <div className="dial"><svg viewBox="0 0 260 260" role="img" aria-label={`সময় বাকি ${format(left)}`}><circle className="track" cx="130" cy="130" r="112"/><circle className="progress" cx="130" cy="130" r="112" strokeDasharray={703.7} strokeDashoffset={703.7*(1-progress)}/><circle className="tip" cx="130" cy="18" r="5" transform={"rotate("+(progress*360)+" 130 130)"}/><line className="second-hand" x1="130" y1="130" x2="130" y2="38" transform={"rotate("+(((duration-left)%60)*6)+" 130 130)"}/><circle className="second-tip" cx="130" cy="38" r="4" transform={"rotate("+(((duration-left)%60)*6)+" 130 130)"}/></svg><div className="readout"><small>{mode==="focus"?"এখন মনোযোগের সময়":"একটু বিশ্রাম নাও"}</small><strong>{format(left)}</strong><span>{Math.round(progress*100)}% সম্পন্ন · {status==="running"?"চলছে":status==="paused"?"বিরতিতে":"প্রস্তুত"}</span></div></div>
      <div className="presets">{[15,25,45,60].map(n=><button key={n} className={duration===n*60?"active":""} onClick={()=>{setMode("focus");choose(n)}}>{n} মিনিট</button>)}</div>
      <div className="custom-time"><label htmlFor="custom-minutes">নিজের সময়</label><input id="custom-minutes" type="number" min="0" max="180" value={customMinutes} onChange={e=>setCustomMinutes(e.target.value)}/><span>:</span><input aria-label="সেকেন্ড" type="number" min="0" max="59" value={customSeconds} onChange={e=>setCustomSeconds(e.target.value)}/><button onClick={()=>{setMode("focus");choose((Number(customMinutes)||0)+(Math.min(59,Math.max(0,Number(customSeconds)||0))/60));}}>সেট</button></div>
      <label className="subject-label" htmlFor="subject">আজ কী পড়বে?</label><input id="subject" value={subject} maxLength={80} onChange={e=>setSubject(e.target.value)} placeholder="যেমন: গণিত — অধ্যায় ৩"/>
      <div className="actions"><button className="primary" onClick={toggle}>{status==="running"?<><Pause size={17}/> বিরতি নাও</>:<><Play size={17}/> {status==="paused"?"আবার শুরু":"শুরু করো"}</>}</button><button className="secondary" onClick={reset}><RotateCcw size={16}/> রিসেট</button></div>
      <div className="foot">✓ অগ্রগতি এই ডিভাইসে সংরক্ষিত <span>{user?"☁ ক্লাউড সিঙ্ক · "+deviceCount+" ডিভাইস":supabase?"◉ অতিথি মোড":"◉ লোকাল মোড"}</span></div>
      {user&&<button className="notify-button" onClick={()=>void enableNotifications()}>🔔 নোটিফিকেশন চালু করো</button>}
    </article>
    <aside><div className="glass quote"><span className="eyebrow">TODAY'S REMINDER</span><h2>একবারে একটি কাজ।</h2><p>মনোযোগ ছড়িয়ে না দিয়ে, নিজের গতিতে এগিয়ে চলো।</p></div><div className="glass goal"><small>তোমার আজকের লক্ষ্য</small><strong>০ <em>/ ৪ সেশন</em></strong><div className="bar"><i/></div><p>প্রথম সেশন শুরু করলেই অগ্রগতি দেখা যাবে।</p></div><div className="mini">✧ <span><b>২৫ মিনিট ফোকাস</b><small>৫ মিনিট বিরতি</small></span></div></aside></section>
    <StudyPlayer/>
    <StatsPanel userId={user?.id ?? null}/>
    <footer>FOCUSFLOW ULTRA · BUILT FOR DEEP WORK</footer>
    <AnimatePresence>{toast&&<motion.div className="toast" role="status" initial={{opacity:0,y:15}} animate={{opacity:1,y:0}} exit={{opacity:0}}>{toast}</motion.div>}</AnimatePresence>
    {showLogin&&<LoginCard onClose={()=>setShowLogin(false)}/>}
  </main>;
}