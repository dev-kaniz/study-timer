import { useEffect, useState } from "react";
import { Award, Download, Flame, Timer, TrendingUp } from "lucide-react";
import { supabase } from "../../lib/supabase";
type Props={userId:string|null};
type Summary={focus_seconds:number;completed_sessions:number;active_days:number};
type Achievement={code:string;title_bn:string;description_bn:string;unlocked:boolean};
type Day={day:string;focus_minutes:number};
const empty:Summary={focus_seconds:0,completed_sessions:0,active_days:0};
export default function StatsPanel({userId}:Props){
 const [summary,setSummary]=useState<Summary>(empty);
 const [days,setDays]=useState<Day[]>([]);
 const [achievements,setAchievements]=useState<Achievement[]>([]);
 const [loading,setLoading]=useState(false);
 const [exporting,setExporting]=useState(false);
 const [exportMessage,setExportMessage]=useState("");
 const [showDelete,setShowDelete]=useState(false);
 const [deleteText,setDeleteText]=useState("");
 const [deleting,setDeleting]=useState(false);
 useEffect(()=>{
  if(!supabase||!userId){setSummary(empty);setDays([]);setAchievements([]);return;}
  let active=true;setLoading(true);
  void Promise.all([
   supabase.rpc("ff_get_user_stats",{p_period:"week"}),
   supabase.rpc("ff_get_streak_calendar",{p_year:new Date().getFullYear()}),
   supabase.from("ff_achievements").select("achievement_code").eq("user_id",userId),
   supabase.from("ff_achievement_catalog").select("code,title_bn,description_bn")
  ]).then(([stats,calendar,unlocked,catalog])=>{
   if(!active)return;
   if(stats.data&&typeof stats.data==="object"){
    const value=stats.data as Record<string,unknown>;
    setSummary({focus_seconds:typeof value.focus_seconds==="number"?value.focus_seconds:0,completed_sessions:typeof value.completed_sessions==="number"?value.completed_sessions:0,active_days:typeof value.active_days==="number"?value.active_days:0});
   }
   if(calendar.data)setDays(calendar.data as Day[]);
   const codes=new Set((unlocked.data??[]).map(item=>item.achievement_code));
   setAchievements((catalog.data??[]).map(item=>({code:item.code,title_bn:item.title_bn,description_bn:item.description_bn,unlocked:codes.has(item.code)})));
   setLoading(false);
  }).catch(()=>{if(active)setLoading(false);});
  return ()=>{active=false;};
 },[userId]);
 async function exportData(format:"json"|"csv"){
  if(!supabase||!userId)return;
  setExporting(true);setExportMessage("");
  try{
   const {data,error}=await supabase.functions.invoke("export-user-data",{body:{format}});
   if(error)throw error;
   const content=typeof data==="string"?data:JSON.stringify(data,null,2);
   const blob=new Blob([content],{type:format==="csv"?"text/csv;charset=utf-8":"application/json;charset=utf-8"});
   const objectUrl=URL.createObjectURL(blob);
   const anchor=document.createElement("a");anchor.href=objectUrl;anchor.download="focusflow-export-"+new Date().toISOString().slice(0,10)+"."+format;anchor.click();
   URL.revokeObjectURL(objectUrl);setExportMessage("ডেটা এক্সপোর্ট প্রস্তুত।");
  }catch(error){setExportMessage(error instanceof Error?error.message:"এক্সপোর্ট করা যায়নি।");}
  finally{setExporting(false);}
 }
 async function deleteAccount(){
  if(!supabase||!userId||deleteText!=="DELETE")return;
  setDeleting(true);setExportMessage("");
  try{
   const {error}=await supabase.functions.invoke("delete-account",{body:{confirm:true}});
   if(error)throw error;
   await supabase.auth.signOut();
   setShowDelete(false);
   setExportMessage("অ্যাকাউন্ট মুছে ফেলার অনুরোধ সম্পন্ন হয়েছে।");
  }catch(error){setExportMessage(error instanceof Error?error.message:"অ্যাকাউন্ট মুছে ফেলা যায়নি।");}
  finally{setDeleting(false);setDeleteText("");}
 }
 const hours=(summary.focus_seconds/3600).toFixed(1);
 const week=days.filter(d=>{const date=new Date(d.day+"T00:00:00Z");const now=new Date();const diff=(now.getTime()-date.getTime())/86400000;return diff>=0&&diff<7;});
 const max=Math.max(1,...week.map(d=>d.focus_minutes));
 return <section className="stats-panel">
  <div className="stats-heading"><div><span className="eyebrow">YOUR PROGRESS</span><h2>তোমার অগ্রগতি</h2></div><span className="stats-status">{loading?"আপডেট হচ্ছে":userId?"ক্লাউড পরিসংখ্যান":"সাইন ইন করলে সিঙ্ক হবে"}</span></div>
  <div className="stats-grid">
   <article><Timer size={18}/><strong>{hours}</strong><span>মোট ফোকাস ঘণ্টা</span></article>
   <article><TrendingUp size={18}/><strong>{summary.completed_sessions}</strong><span>সম্পন্ন সেশন</span></article>
   <article><Flame size={18}/><strong>{summary.active_days}</strong><span>সক্রিয় দিন</span></article>
  </div>
  <div className="weekly-card"><strong>এই সপ্তাহের ফোকাস</strong><div className="weekly-bars">{Array.from({length:7},(_,index)=>{const date=new Date();date.setUTCHours(0,0,0,0);date.setUTCDate(date.getUTCDate()-(6-index));const key=date.toISOString().slice(0,10);const value=week.find(d=>d.day===key)?.focus_minutes??0;return <div className="weekly-day" key={key}><span className="bar-value">{value?value+"m":""}</span><i style={{height:Math.max(5,(value/max)*76)+"px"}}/><small>{["রবি","সোম","মঙ্গল","বুধ","বৃহঃ","শুক্র","শনি"][date.getUTCDay()]}</small></div>;})}</div></div>
  <div className="export-actions">{userId&&<><button disabled={exporting} onClick={()=>void exportData("json")}><Download size={14}/> JSON এক্সপোর্ট</button><button disabled={exporting} onClick={()=>void exportData("csv")}><Download size={14}/> CSV এক্সপোর্ট</button></>}{exportMessage&&<small role="status">{exportMessage}</small>}</div>
  <div className="danger-zone"><button onClick={()=>setShowDelete(true)}>অ্যাকাউন্ট স্থায়ীভাবে মুছে ফেলো</button></div>
  {showDelete&&<div className="modal-backdrop" role="presentation"><section className="login-modal" role="dialog" aria-modal="true" aria-labelledby="delete-title"><button className="modal-close" onClick={()=>setShowDelete(false)} aria-label="বন্ধ করো">×</button><span className="eyebrow">DANGER ZONE</span><h2 id="delete-title">অ্যাকাউন্ট মুছে ফেলবে?</h2><p>তোমার FocusFlow প্রোফাইল, সেশন, প্লেলিস্ট, queue এবং ক্লাউড ডেটা স্থায়ীভাবে মুছে যাবে। এই কাজ ফেরানো যাবে না।</p><label htmlFor="delete-confirm">নিশ্চিত করতে DELETE লিখো</label><input id="delete-confirm" value={deleteText} onChange={event=>setDeleteText(event.target.value)} autoComplete="off"/><button className="primary login-submit" disabled={deleting||deleteText!=="DELETE"} onClick={()=>void deleteAccount()}>{deleting?"মুছে ফেলা হচ্ছে…":"স্থায়ীভাবে মুছে ফেলো"}</button><button className="guest-button" onClick={()=>setShowDelete(false)}>বাতিল</button></section></div>}
  <div className="achievements-card"><div className="achievements-heading"><Award size={17}/><strong>অর্জনসমূহ</strong></div><div className="achievement-list">{achievements.map(item=><div key={item.code} className={item.unlocked?"achievement unlocked":"achievement"}><span>{item.unlocked?"🏅":"🔒"}</span><div><b>{item.title_bn}</b><small>{item.description_bn}</small></div></div>)}</div></div>
 </section>;
}