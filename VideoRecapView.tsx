
import React, { useState, useRef, useEffect } from 'react';
import { analyzeVideo, generateSpeech, audioContext } from './geminiService';
import { db } from './supabaseService';
import { ToolConfig } from './types';

const VOICES = [
  { id: 'v1', name: 'Kyaw Swar (Deep)', gender: 'MALE', apiVoice: 'Charon' },
  { id: 'v2', name: 'May Thet (Soft)', gender: 'FEMALE', apiVoice: 'Kore' },
  { id: 'v3', name: 'Thura (News)', gender: 'MALE', apiVoice: 'Fenrir' },
  { id: 'v4', name: 'Hnin Wutyi (Emotional)', gender: 'FEMALE', apiVoice: 'Zephyr' }
];

const ASPECT_RATIOS = [ { label: 'ORIGINAL', w: 0, h: 0 }, { label: '16:9 (YouTube)', w: 16, h: 9 }, { label: '9:16 (TikTok)', w: 9, h: 16 } ];

interface ScriptSegment { time: number; text: string; audioStart?: number; audioEnd?: number; }

export default function VideoRecapView() {
  const [file, setFile] = useState<File | null>(null);
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [statusText, setStatusText] = useState('');
  const [scriptSegments, setScriptSegments] = useState<ScriptSegment[]>([]);
  const [fullScriptText, setFullScriptText] = useState('');
  const [audioBlobUrl, setAudioBlobUrl] = useState<string | null>(null);
  const [audioDuration, setAudioDuration] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [aspectRatio, setAspectRatio] = useState(ASPECT_RATIOS[0]);
  const [selectedVoice, setSelectedVoice] = useState(VOICES[0].id);
  const [toolConfig, setToolConfig] = useState<ToolConfig | null>(null);

  const videoRef = useRef<HTMLVideoElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reqRef = useRef<number>(undefined);

  useEffect(() => {
    const loadConfig = async () => {
      const configs = await db.getToolConfigs();
      const conf = configs.find(c => c.id === 'video_recap');
      if (conf) setToolConfig(conf);
    };
    loadConfig();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const f = e.target.files[0]; setFile(f); const url = URL.createObjectURL(f);
      setVideoSrc(url); setFullScriptText(''); setScriptSegments([]); setAudioBlobUrl(null);
      setIsPlaying(false); setProgress(0);
    }
  };

  const handleProcess = async () => {
    if (!file) return;
    setAnalyzing(true); setStatusText("ANALYZING VIDEO...");
    try {
      const raw = await analyzeVideo(file, file.type || 'video/mp4', 'Burmese');
      let segments: ScriptSegment[] = [];
      try { segments = JSON.parse(raw); } catch { segments = [{ time: 0, text: raw }]; }
      const text = segments.map(s => s.text).join(' '); setFullScriptText(text);
      
      setStatusText("GENERATING NARRATION...");
      const voiceObj = VOICES.find(v => v.id === selectedVoice) || VOICES[0];
      const audioB64 = await generateSpeech(text, voiceObj.apiVoice);
      if (audioB64) {
        const binaryString = atob(audioB64);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) bytes[i] = binaryString.charCodeAt(i);
        const blob = new Blob([bytes], { type: 'audio/wav' });
        const url = URL.createObjectURL(blob); setAudioBlobUrl(url);
        const tempAudio = new Audio(url);
        tempAudio.onloadedmetadata = () => {
          setAudioDuration(tempAudio.duration);
          let pointer = 0;
          setScriptSegments(segments.map(s => {
            const dur = (s.text.length / text.length) * tempAudio.duration;
            const res = { ...s, audioStart: pointer, audioEnd: pointer + dur };
            pointer += dur; return res;
          }));
          setAnalyzing(false);
        };
      } else { setScriptSegments(segments); setAnalyzing(false); }
    } catch (err: any) { alert(err.message); setAnalyzing(false); }
  };

  useEffect(() => {
    const render = () => {
      const video = videoRef.current; const canvas = canvasRef.current; const audio = audioRef.current;
      if (video && canvas && audio && video.readyState >= 2) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          let tw = video.videoWidth; let th = video.videoHeight;
          if (aspectRatio.w > 0) { tw = 720 * (aspectRatio.w / aspectRatio.h); th = 720; }
          if (canvas.width !== tw) { canvas.width = tw; canvas.height = th; }
          const effTime = (audioBlobUrl && !audio.paused) ? audio.currentTime : video.currentTime;
          if (isPlaying) setProgress((effTime / (audioDuration || video.duration || 1)) * 100);
          ctx.fillStyle = '#000'; ctx.fillRect(0, 0, tw, th);
          const scale = Math.max(tw / video.videoWidth, th / video.videoHeight);
          const dw = video.videoWidth * scale; const dh = video.videoHeight * scale;
          ctx.drawImage(video, (tw - dw) / 2, (th - dh) / 2, dw, dh);
          let active = scriptSegments.find(s => effTime >= (s.audioStart || 0) && effTime < (s.audioEnd || Infinity));
          if (active) {
            ctx.font = `bold ${th * 0.05}px 'Padauk'`; ctx.textAlign = 'center'; ctx.fillStyle = 'yellow';
            ctx.fillText(active.text, tw / 2, th * 0.85);
          }
        }
      }
      reqRef.current = requestAnimationFrame(render);
    };
    reqRef.current = requestAnimationFrame(render);
    return () => cancelAnimationFrame(reqRef.current!);
  }, [isPlaying, aspectRatio, scriptSegments, audioBlobUrl]);

  const dynamicHowTo = toolConfig?.howToUseMy ? toolConfig.howToUseMy.split('\n').filter(s => s.trim()) : ["၁။ ဗီဒီယို တင်ပါ။", "၂။ AI ကို Recap လုပ်ခိုင်းပါ။"];
  const dynamicTips = toolConfig?.proTipsMy ? toolConfig.proTipsMy.split('\n').filter(s => s.trim()) : ["! ဗီဒီယိုအရည်အသွေး ကောင်းမွန်ပါက AI က ပိုမိုတိကျစွာ Recap လုပ်နိုင်ပါတယ်။"];

  return (
    <div className="flex flex-col gap-6 pb-32 max-w-2xl mx-auto px-1 animate-in fade-in duration-500">
      <div className="neon-glass rainbow-neon-frame rounded-[40px] p-8 space-y-6 border border-white/10 shadow-3xl relative overflow-hidden">
        <h2 className="text-xl font-black text-white text-center uppercase tracking-tighter">{toolConfig?.nameMy || 'VIDEO'} <span className="text-blue-400">RECAP</span></h2>
        
        <div className="bg-black rounded-[32px] overflow-hidden border border-white/10 shadow-2xl aspect-square flex items-center justify-center relative">
          {!videoSrc ? (
            <label className="cursor-pointer text-slate-500 uppercase text-[10px] font-black tracking-widest">+ UPLOAD VIDEO<input type="file" accept="video/*" onChange={handleFileChange} className="hidden" /></label>
          ) : (
            <>
              <video ref={videoRef} src={videoSrc} className="hidden" muted playsInline />
              <audio ref={audioRef} src={audioBlobUrl || undefined} className="hidden" />
              <canvas ref={canvasRef} className="w-full h-full object-contain" />
            </>
          )}
          {analyzing && <div className="absolute inset-0 bg-black/90 flex flex-col items-center justify-center text-blue-400 text-[10px] font-black uppercase">{statusText}</div>}
        </div>
        
        <div className="space-y-4">
          <div className="space-y-1">
              <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-1">SELECT VOICE ARTIST</label>
              <select value={selectedVoice} onChange={e => setSelectedVoice(e.target.value)} className="w-full bg-[#0a0f1d] border border-white/10 rounded-xl p-3 text-[10px] font-black text-white outline-none shadow-xl">{VOICES.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}</select>
          </div>
          <button onClick={() => { if (!audioBlobUrl && !analyzing) handleProcess(); else setIsPlaying(!isPlaying); if(audioRef.current) isPlaying ? audioRef.current.pause() : audioRef.current.play(); if(videoRef.current) isPlaying ? videoRef.current.pause() : videoRef.current.play(); }} disabled={!videoSrc} className="w-full py-5 rounded-[28px] jewel-sapphire jewel-surface text-white font-black text-xs uppercase tracking-[0.4em] shadow-3xl transition-all">
            {analyzing ? 'AI IS ANALYZING...' : (audioBlobUrl ? (isPlaying ? 'PAUSE PREVIEW' : '▶ PLAY RECAP') : '⚡ START AI RECAP')}
          </button>
        </div>
      </div>

      {/* DYNAMIC HOW TO USE */}
      <div className="neon-glass rounded-[40px] p-10 space-y-6 border border-white/5 shadow-2xl relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-1.5 h-full bg-blue-500 group-hover:w-2 transition-all"></div>
          <h3 className="text-lg font-black text-white uppercase tracking-tighter flex items-center gap-3"><div className="w-1.5 h-6 bg-blue-500 rounded-full"></div> HOW TO USE</h3>
          <div className="space-y-4">
              <ul className="space-y-4 pl-2 text-[13px] font-bold text-slate-400">
                  {dynamicHowTo.map((t, idx) => (
                      <li key={idx} className="flex gap-4 items-start"><span className="text-blue-500 font-black shrink-0 mt-0.5">•</span>{t}</li>
                  ))}
              </ul>
          </div>
      </div>

      {/* DYNAMIC PRO TIPS */}
      <div className="neon-glass rounded-[40px] p-10 space-y-6 border border-amber-500/10 shadow-2xl relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-1.5 h-full bg-amber-500 group-hover:w-2 transition-all"></div>
          <h3 className="text-lg font-black text-white uppercase tracking-tighter flex items-center gap-3"><div className="w-1.5 h-6 bg-amber-500 rounded-full"></div> PRO TIPS & WARNINGS</h3>
          <div className="space-y-5">
              {dynamicTips.map((text, idx) => (
                  <p key={idx} className="text-[14px] font-bold text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-orange-500 leading-relaxed border-b border-white/5 pb-3 last:border-none">{text}</p>
              ))}
          </div>
      </div>
    </div>
  );
}
