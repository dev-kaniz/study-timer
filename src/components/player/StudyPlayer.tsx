import { useEffect, useId, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import { supabase } from "../../lib/supabase";
import { Bookmark, ChevronDown, Maximize2, Pause, Play, Plus, Shuffle, SkipForward, Trash2, Volume2, X } from "lucide-react";

type QueueItem = { id: string; title: string };
type Player = {
  playVideo(): void; pauseVideo(): void; seekTo(seconds: number, allowSeekAhead: boolean): void;
  getCurrentTime(): number; getDuration(): number; setVolume(volume: number): void;
  setPlaybackRate(rate: number): void; setPlaybackQuality(quality: string): void; destroy(): void;
};
type YTNamespace = {
  Player: new (element: HTMLElement, options: {
    videoId: string;
    playerVars: Record<string, string | number>;
    events: {
      onReady: (event: { target: Player }) => void;
      onStateChange: (event: { data: number }) => void;
      onError: (event: { data: number }) => void;
    };
  }) => Player;
  PlayerState: { ENDED: number; PLAYING: number; PAUSED: number };
};
declare global { interface Window { YT?: YTNamespace; onYouTubeIframeAPIReady?: () => void } }
const queueKey = "focusflow.youtube.queue.v1";
const libraryKey = "focusflow.youtube.library.v1";
function readList<T>(key: string): T[] { try { const value: unknown = JSON.parse(localStorage.getItem(key) ?? "[]"); return Array.isArray(value) ? value as T[] : []; } catch { return []; } }
function parseVideoId(input: string): string | null {
  const value = input.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(value)) return value;
  try {
    const url = new URL(value);
    if (url.hostname === "youtu.be") return url.pathname.slice(1).split("/")[0]?.match(/^[A-Za-z0-9_-]{11}$/)?.[0] ?? null;
    if (url.hostname.endsWith("youtube.com")) {
      const id = url.searchParams.get("v") ?? url.pathname.split("/").filter(Boolean).at(-1) ?? "";
      return /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
    }
  } catch { /* not a URL */ }
  return null;
}
function loadYouTubeApi(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  return new Promise((resolve, reject) => {
    const previous = window.onYouTubeIframeAPIReady;
    const timeout = window.setTimeout(() => reject(new Error("YouTube player load timed out")), 15000);
    window.onYouTubeIframeAPIReady = () => {
      previous?.();
      window.clearTimeout(timeout);
      if (window.YT) resolve(window.YT); else reject(new Error("YouTube player API unavailable"));
    };
    let script = document.querySelector<HTMLScriptElement>('script[data-focusflow-youtube="true"]');
    if (!script) {
      script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      script.dataset.focusflowYoutube = "true";
      script.onerror = () => { window.clearTimeout(timeout); reject(new Error("YouTube player script could not load")); };
      document.head.appendChild(script);
    }
  });
}
function parsePlaylistId(input:string):string|null{try{const url=new URL(input.trim());const id=url.searchParams.get("list");return id&&/^[A-Za-z0-9_-]{10,80}$/.test(id)?id:null;}catch{return /^[A-Za-z0-9_-]{10,80}$/.test(input.trim())?input.trim():null;}}
type PlaylistItem={snippet?:{title?:string};contentDetails?:{videoId?:string}};
function timeLabel(seconds: number): string {
  const value = Math.max(0, Math.floor(seconds));
  return String(Math.floor(value / 60)).padStart(2, "0") + ":" + String(value % 60).padStart(2, "0");
}
export default function StudyPlayer() {
  const [input, setInput] = useState("");
  const [queue, setQueue] = useState<QueueItem[]>(() => readList<QueueItem>(queueKey));
  const [library, setLibrary] = useState<string[]>(() => readList<string>(libraryKey));
  const [videoId, setVideoId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [duration, setDuration] = useState(0);
  const [current, setCurrent] = useState(0);
  const [volume, setVolume] = useState(70);
  const [speed, setSpeed] = useState("1");
  const [error, setError] = useState("");
  const [cinema, setCinema] = useState(false);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [collapsed, setCollapsed] = useState(false);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const playerRef = useRef<Player | null>(null);
  const mountRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ x: number; y: number; startX: number; startY: number } | null>(null);
  const containerId = "ff-player-" + useId().replace(/:/g, "");
  useEffect(() => { try { localStorage.setItem(queueKey, JSON.stringify(queue)); } catch { /* storage unavailable */ } }, [queue]);
  useEffect(() => { try { localStorage.setItem(libraryKey, JSON.stringify(library)); } catch { /* storage unavailable */ } }, [library]);
  useEffect(() => {
    if (!videoId || !mountRef.current) return;
    let cancelled = false;
    setError("");
    void loadYouTubeApi().then((YT) => {
      if (cancelled || !mountRef.current) return;
      playerRef.current?.destroy();
      playerRef.current = new YT.Player(mountRef.current, {
        videoId,
        playerVars: { autoplay: 0, controls: 0, modestbranding: 1, rel: 0, fs: 0, disablekb: 1, playsinline: 1, enablejsapi: 1, origin: window.location.origin },
        events: {
          onReady: (event) => { setDuration(event.target.getDuration()); event.target.setVolume(volume); },
          onStateChange: (event) => {
            setIsPlaying(event.data === YT.PlayerState.PLAYING);
            if (event.data === YT.PlayerState.ENDED) { setIsPlaying(false); setCurrent(0); }
          },
          onError: () => setError("এই ভিডিওটি চালানো যাচ্ছে না। ভিডিওটি ব্যক্তিগত বা অনুপলব্ধ হতে পারে।")
        }
      });
    }).catch((cause: unknown) => setError(cause instanceof Error ? cause.message : "YouTube player load failed"));
    return () => { cancelled = true; playerRef.current?.destroy(); playerRef.current = null; };
  }, [videoId]);
  useEffect(() => {
    if (!isPlaying || !playerRef.current) return;
    const id = window.setInterval(() => {
      const player = playerRef.current;
      if (!player) return;
      setCurrent(player.getCurrentTime());
      setDuration(player.getDuration());
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPlaying, videoId]);
  useEffect(() => {
    if (!cinema || !controlsVisible) return;
    const id = window.setTimeout(() => setControlsVisible(false), 5000);
    return () => window.clearTimeout(id);
  }, [cinema, controlsVisible]);
  function revealControls() { setControlsVisible(true); }
  async function addVideo() {
    const playlistId=parsePlaylistId(input);
    if(playlistId){
      if(!supabase){setError("প্লেলিস্ট আনতে ক্লাউড সংযোগ দরকার।");return;}
      setError("প্লেলিস্ট লোড হচ্ছে…");
      const {data,error:fetchError}=await supabase.functions.invoke("yt-playlist-fetch",{body:{playlistId,maxResults:50}});
      if(fetchError){setError(fetchError.message.includes("YOUTUBE_NOT_CONFIGURED")?"YouTube API key এখনো সংযুক্ত হয়নি।":"প্লেলিস্ট লোড করা যায়নি।");return;}
      const result=data as {items?:PlaylistItem[]};
      const items=(result.items??[]).flatMap(item=>{const id=item.contentDetails?.videoId;if(!id)return[];return[{id,title:item.snippet?.title??("YouTube video · "+id)}];});
      setQueue(old=>{const existing=new Set(old.map(item=>item.id));return [...old,...items.filter(item=>!existing.has(item.id))];});
      if(!videoId&&items[0])setVideoId(items[0].id);
      setInput("");setError(items.length?items.length+"টি ভিডিও queue-তে যোগ হয়েছে।":"এই প্লেলিস্টে ভিডিও পাওয়া যায়নি।");return;
    }
    const id = parseVideoId(input);
    if (!id) { setError("সঠিক YouTube ভিডিও URL, playlist URL বা ID দাও।"); return; }
    setError("");
    setQueue((old) => old.some((item) => item.id === id) ? old : [...old, { id, title: "YouTube video · " + id }]);
    if (!videoId) setVideoId(id);
    setInput("");
  }
  function removeVideo(id: string) { setQueue((old) => old.filter((item) => item.id !== id)); }
  function shuffleQueue() {
    setQueue((old) => {
      const copy = [...old];
      for (let i = copy.length - 1; i > 0; i -= 1) { const j = Math.floor(Math.random() * (i + 1)); const left = copy[i]; const right = copy[j]; if (left && right) { copy[i] = right; copy[j] = left; } }
      return copy;
    });
  }
  function playNext() {
    const index = queue.findIndex((item) => item.id === videoId);
    const next = queue[index + 1] ?? queue[0];
    if (next) setVideoId(next.id);
  }
  function toggleLibrary() {
    if (!videoId) return;
    setLibrary((old) => old.includes(videoId) ? old.filter((id) => id !== videoId) : [...old, videoId]);
  }
  function dragStart(event: ReactPointerEvent<HTMLDivElement>) {
    dragRef.current = { x: offset.x, y: offset.y, startX: event.clientX, startY: event.clientY };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function dragMove(event: React.PointerEvent<HTMLDivElement>) {
    if (!dragRef.current) return;
    setOffset({ x: dragRef.current.x + event.clientX - dragRef.current.startX, y: dragRef.current.y + event.clientY - dragRef.current.startY });
  }
  function dragEnd() { dragRef.current = null; }
  return <section className="study-panel">
    <div className="study-panel-head"><div><span className="eyebrow">STUDY PLAYER</span><h2>তোমার পড়ার ভিডিও</h2><p>ভিডিও যোগ করো, নিজের queue তৈরি করো, আর মনোযোগ ধরে রাখো।</p></div><span className="privacy-pill">YouTube embed</span></div>
    <div className="video-add-row"><input aria-label="YouTube video URL" value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") addVideo(); }} placeholder="YouTube ভিডিও বা playlist URL পেস্ট করো"/><button onClick={()=>void addVideo()}><Plus size={16}/> যোগ করো</button></div>
    {error && <p className="player-error" role="status">{error}</p>}
    {videoId && <div className={"floating-player " + (cinema ? "cinema " : "") + (controlsVisible ? "controls-visible" : "controls-hidden")} style={{ transform: "translate(" + offset.x + "px," + offset.y + "px)" }} onMouseMove={revealControls} onTouchStart={revealControls}>
      <div className="floating-head" onPointerDown={dragStart} onPointerMove={dragMove} onPointerUp={dragEnd} onPointerCancel={dragEnd}><span>FOCUSFLOW PLAYER · {videoId}</span><div><button aria-label="Player ছোট করো" onClick={() => setCollapsed((v) => !v)}><ChevronDown size={15}/></button><button aria-label="Player বন্ধ করো" onClick={() => { setVideoId(null); setIsPlaying(false); }}><X size={15}/></button></div></div>
      {!collapsed && <><div className="youtube-frame"><div id={containerId} ref={mountRef}/></div><div className="player-toolbar">
        <div className="player-main-controls"><button aria-label={isPlaying ? "Pause video" : "Play video"} onClick={() => { if (isPlaying) playerRef.current?.pauseVideo(); else playerRef.current?.playVideo(); }}>{isPlaying ? <Pause size={18}/> : <Play size={18}/>}</button><button aria-label="Next video" onClick={playNext}><SkipForward size={17}/></button><span>{timeLabel(current)} / {timeLabel(duration)}</span></div>
        <input aria-label="ভিডিওর অগ্রগতি" type="range" min={0} max={Math.max(1,duration)} value={Math.min(current,duration)} onChange={(event) => { const value=Number(event.target.value);setCurrent(value);playerRef.current?.seekTo(value,true); }}/>
        <div className="player-secondary-controls"><Volume2 size={15}/><input aria-label="ভলিউম" type="range" min={0} max={100} value={volume} onChange={(event) => { const value=Number(event.target.value);setVolume(value);playerRef.current?.setVolume(value); }}/><select aria-label="Playback speed" value={speed} onChange={(event) => {setSpeed(event.target.value);playerRef.current?.setPlaybackRate(Number(event.target.value));}}><option value="0.75">0.75×</option><option value="1">1×</option><option value="1.25">1.25×</option><option value="1.5">1.5×</option><option value="2">2×</option></select><button aria-label="ভিডিও সেভ করো" onClick={toggleLibrary}><Bookmark size={15} fill={library.includes(videoId) ? "currentColor" : "none"}/></button><button aria-label="Cinema mode" onClick={() => {setCinema((v)=>!v);setControlsVisible(true);}}><Maximize2 size={15}/></button></div>
      </div></>}
    </div>}
    <div className="queue-card"><div className="queue-head"><strong>প্লে queue <small>{queue.length} ভিডিও</small></strong><div><button onClick={shuffleQueue} aria-label="Shuffle queue"><Shuffle size={15}/></button><button onClick={() => setQueue([])} aria-label="Clear queue"><Trash2 size={15}/></button></div></div>
      {queue.length===0 ? <p className="empty-queue">এখনো queue খালি। উপরে একটি YouTube ভিডিও যোগ করো।</p> : <ul>{queue.map((item,index)=><li key={item.id} className={item.id===videoId?"playing":""}><button className="queue-play" onClick={()=>setVideoId(item.id)}><span>{String(index+1).padStart(2,"0")}</span><span><b>{item.title}</b><small>{item.id}</small></span></button><button className="queue-remove" aria-label="ভিডিও মুছে ফেলো" onClick={()=>removeVideo(item.id)}><X size={15}/></button></li>)}</ul>}
    </div>
    {library.length>0&&<div className="saved-library"><strong>সেভ করা ভিডিও</strong><div>{library.map(id=><button key={id} onClick={()=>setVideoId(id)}>{id}</button>)}</div></div>}
  </section>;
}