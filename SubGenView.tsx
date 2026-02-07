import React, { useState, useRef, useEffect } from 'react';
import { generateVideoSubtitles } from './geminiService';

interface Subtitle { id: number; startTime: number; endTime: number; text: string; }

export default function SubGenView() {
  const [file, setFile] = useState<File | null>(null);
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [subtitles, setSubtitles] = useState<Subtitle[]>([]);
  const [status, setStatus] = useState<'IDLE' | 'ANALYZING' | 'READY'>('IDLE');

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      const f = e.target.files[0]; setFile(f); setVideoSrc(URL.createObjectURL(f));
      setStatus('IDLE'); setSubtitles([]);
    }
  };

  const handleAnalyze = async () => {
    if (!file) return;
    setStatus('ANALYZING');
    try {
      const reader = new FileReader(); reader.readAsDataURL(file);
      reader.onload = async () => {
        const base64 = (reader.result as string).split(',')[1];
        const srt = await generateVideoSubtitles(base64, file.type);
        if (srt) {
          const regex = /(\d+)\n(\d{2}:\d{2}:\d{2},\d{3}) --> (\d{2}:\d{2}:\d{2},\d{3})\n([\s\S]*?)(?=\n\n|\n$|$)/g;
          const subs: Subtitle[] = []; let m;
          const toSec = (t: string) => { const p = t.split(':'); const s = p[2].split(','); return parseInt(p[0]) * 3600 + parseInt(p[1]) * 60 + parseInt(s[0]) + parseInt(s[1]) / 1000; };
          while ((m = regex.exec(srt)) !== null) { subs.push({ id: parseInt(m[1]), startTime: toSec(m[2]), endTime: toSec(m[3]), text: m[4].trim() }); }
          setSubtitles(subs); setStatus('READY');
        }
      };
    } catch { setStatus('IDLE'); }
  };

  useEffect(() => {
    const render = () => {
      const video = videoRef.current; const canvas = canvasRef.current;
      if (video && canvas && video.readyState >= 2) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          if (canvas.width !== video.videoWidth) { canvas.width = video.videoWidth; canvas.height = video.videoHeight; }
          ctx.drawImage(video, 0, 0);
          const active = subtitles.find(s => video.currentTime >= s.startTime && video.currentTime <= s.endTime);
          if (active) {
            ctx.font = `bold ${canvas.height * 0.05}px Arial`; ctx.textAlign = 'center'; ctx.fillStyle = 'white';
            ctx.strokeStyle = 'black'; ctx.lineWidth = 4; ctx.strokeText(active.text, canvas.width / 2, canvas.height * 0.9);
            ctx.fillText(active.text, canvas.width / 2, canvas.height * 0.9);
          }
        }
      }
      requestAnimationFrame(render);
    };
    requestAnimationFrame(render);
  }, [subtitles]);

  return (
    <div className="space-y-6 pb-40 max-w-lg mx-auto">
      <div className="bg-black rounded-[32px] overflow-hidden relative aspect-video border border-white/10 shadow-2xl">
        <video ref={videoRef} src={videoSrc || undefined} className="hidden" playsInline />
        <canvas ref={canvasRef} className="w-full h-full object-contain" />
        {status === 'ANALYZING' && <div className="absolute inset-0 bg-black/80 flex items-center justify-center text-white text-[10px] font-black uppercase animate-pulse">AI ANALYZING...</div>}
      </div>
      <div className="flex flex-col gap-2">
        {!videoSrc ? (
          <label className="w-full py-4 bg-slate-900 rounded-2xl text-center text-white text-[10px] font-black uppercase cursor-pointer">UPLOAD VIDEO<input type="file" onChange={handleFileChange} className="hidden" /></label>
        ) : status === 'IDLE' ? (
          <button onClick={handleAnalyze} className="w-full py-4 bg-blue-600 rounded-2xl text-white font-black text-[10px] uppercase">START AI SUB GEN</button>
        ) : (
          <button onClick={() => videoRef.current?.paused ? videoRef.current.play() : videoRef.current.pause()} className="w-full py-4 bg-emerald-600 rounded-2xl text-white font-black text-[10px] uppercase">PREVIEW VIDEO</button>
        )}
      </div>
    </div>
  );
}