
import React, { useState, useRef, useEffect } from 'react';
import { generateVideoSubtitles } from './geminiService';

interface Subtitle {
  id: number;
  startTime: number;
  endTime: number;
  text: string;
}

type Mode = 'SUB_SWAP' | 'TRANSFORMATIVE';
type MaskType = 'OFF' | 'BLUR' | 'SOLID';

const CHARACTERS = [
  { id: 'none', name: 'No Character', img: '' },
  { id: 'c1', name: 'Narrator Male', img: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop' },
  { id: 'c2', name: 'Narrator Female', img: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&h=200&fit=crop' },
  { id: 'c3', name: 'News Anchor', img: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&h=200&fit=crop' },
  { id: 'c4', name: 'Vlogger', img: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=200&h=200&fit=crop' },
];

const VOICES = Array.from({ length: 20 }, (_, i) => ({
  id: `v${i}`,
  name: i % 2 === 0 ? `Male Voice ${i/2 + 1}` : `Female Voice ${Math.ceil(i/2)}`,
  gender: i % 2 === 0 ? 'MALE' : 'FEMALE'
}));

const SubGenView: React.FC = () => {
  const [apiType, setApiType] = useState<'app' | 'own'>('app');
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('master_subgen_api_key') || '');
  const [file, setFile] = useState<File | null>(null);
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [srtContent, setSrtContent] = useState('');
  const [subtitles, setSubtitles] = useState<Subtitle[]>([]);
  
  // Processing State
  const [status, setStatus] = useState<'IDLE' | 'ANALYZING' | 'READY' | 'BURNING'>('IDLE');
  const [progress, setProgress] = useState(0);
  const [processStep, setProcessStep] = useState(0); // 1: Upload, 2: AI, 3: Trans, 4: Gen

  // --- NEW FEATURES STATES ---
  const [mode, setMode] = useState<Mode>('SUB_SWAP');
  
  // Mode 1: Sub Swap Settings
  const [maskMode, setMaskMode] = useState<MaskType>('SOLID'); 
  // Mask Geometry (Percentages 0-100)
  const [maskX, setMaskX] = useState(0);
  const [maskY, setMaskY] = useState(85);
  const [maskW, setMaskW] = useState(100);
  const [maskH, setMaskH] = useState(15);
  
  const [maskOpacity, setMaskOpacity] = useState(1.0); 
  const [textSize, setTextSize] = useState(1.0); 
  const [textStyle, setTextStyle] = useState<'GOLD' | 'WHITE' | 'NEON'>('GOLD');

  // Mode 2: Transformative Settings
  const [flipVideo, setFlipVideo] = useState(true);
  const [autoColor, setAutoColor] = useState(true);
  const [dynamicZoom, setDynamicZoom] = useState(true);
  const [selectedChar, setSelectedChar] = useState('none');
  const [selectedVoice, setSelectedVoice] = useState(VOICES[0].id);

  // Refs
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chunksRef = useRef<Blob[]>([]);
  const charImgRef = useRef<HTMLImageElement | null>(null);
  const playPromiseRef = useRef<Promise<void> | null>(null);
  // Fix: added initial value undefined to satisfy useRef signature on line 70
  const reqRef = useRef<number>(undefined);

  useEffect(() => {
    localStorage.setItem('master_subgen_api_key', apiKey);
  }, [apiKey]);

  // Load Character Image
  useEffect(() => {
    if (selectedChar !== 'none') {
        const char = CHARACTERS.find(c => c.id === selectedChar);
        if (char) {
            const img = new Image();
            img.crossOrigin = "anonymous";
            img.src = char.img;
            img.onload = () => { charImgRef.current = img; };
        }
    } else {
        charImgRef.current = null;
    }
  }, [selectedChar]);

  const parseSRT = (data: string): Subtitle[] => {
    const regex = /(\d+)\n(\d{2}:\d{2}:\d{2},\d{3}) --> (\d{2}:\d{2}:\d{2},\d{3})\n([\s\S]*?)(?=\n\n|\n$|$)/g;
    const subs: Subtitle[] = [];
    let match;
    const timeToSeconds = (t: string) => {
      const p = t.split(':');
      const s = p[2].split(',');
      return parseInt(p[0]) * 3600 + parseInt(p[1]) * 60 + parseInt(s[0]) + parseInt(s[1]) / 1000;
    };
    while ((match = regex.exec(data)) !== null) {
      subs.push({
        id: parseInt(match[1]),
        startTime: timeToSeconds(match[2]),
        endTime: timeToSeconds(match[3]),
        text: match[4].replace(/<[^>]*>/g, '').trim(),
      });
    }
    return subs;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const f = e.target.files[0];
      setFile(f);
      const url = URL.createObjectURL(f);
      setVideoSrc(url);
      setSrtContent('');
      setSubtitles([]);
      setStatus('IDLE');
      setProcessStep(1); 
    }
  };

  const handleAnalyze = async () => {
    if (!file) return;
    if (apiType === 'own' && !apiKey) return alert("API Key ထည့်သွင်းပါ။");
    
    setStatus('ANALYZING');
    setProcessStep(2); 

    try {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = async () => {
        const res = reader.result as string;
        if (!res) {
            alert("File read error.");
            setStatus('IDLE');
            setProcessStep(1);
            return;
        }
        const base64 = res.split(',')[1];
        
        setTimeout(() => setProcessStep(3), 2000); 

        const srt = await generateVideoSubtitles(base64, file.type, apiType === 'own' ? apiKey : undefined);
        
        if (srt) {
          setProcessStep(4); 
          setSrtContent(srt);
          const parsed = parseSRT(srt + "\n\n");
          setSubtitles(parsed);
          setTimeout(() => setStatus('READY'), 1000);
        } else {
            alert("Subtitle Generation Failed. Please try again.");
            setStatus('IDLE');
            setProcessStep(1);
        }
      };
    } catch (error) {
      console.error(error);
      setStatus('IDLE');
      setProcessStep(1);
    }
  };

  const handleBurnAndDownload = async () => {
    if (!videoRef.current || !canvasRef.current) return;
    setStatus('BURNING');
    setProgress(0);
    const video = videoRef.current;
    const canvas = canvasRef.current;
    
    const canvasStream = canvas.captureStream(30);
    
    let finalStream;
    try {
        // @ts-ignore
        const audioStream = video.captureStream ? video.captureStream() : video.mozCaptureStream();
        const audioTracks = audioStream.getAudioTracks();
        if (audioTracks.length > 0) {
            finalStream = new MediaStream([...canvasStream.getVideoTracks(), ...audioTracks]);
        } else {
             finalStream = canvasStream;
        }
    } catch (e) {
        console.warn("Audio capture failed, defaulting to silent", e);
        finalStream = canvasStream;
    }
    
    const recorder = new MediaRecorder(finalStream, { mimeType: 'video/webm;codecs=vp9', videoBitsPerSecond: 8000000 });
    
    chunksRef.current = [];
    recorder.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
    recorder.onstop = () => {
       const blob = new Blob(chunksRef.current, { type: 'video/webm' });
       const url = URL.createObjectURL(blob);
       const a = document.createElement('a');
       a.href = url;
       a.download = `TRANSFORMED_${mode}_${Date.now()}.webm`;
       a.click();
       setStatus('READY');
    };

    recorder.start();
    video.currentTime = 0;
    video.muted = false; 
    
    try {
        await video.play();
    } catch (err) {
        console.error("Auto-play failed", err);
    }

    const duration = video.duration;
    const interval = setInterval(() => {
        if (video.ended) {
            clearInterval(interval);
            recorder.stop();
        } else {
            setProgress((video.currentTime / duration) * 100);
        }
    }, 500);
  };

  const safePlay = async () => {
      const v = videoRef.current;
      if (!v) return;
      
      try {
          if (v.paused) {
             playPromiseRef.current = v.play();
             await playPromiseRef.current;
          } else {
             if (playPromiseRef.current !== null) {
                 await playPromiseRef.current;
                 v.pause();
                 playPromiseRef.current = null;
             } else {
                 v.pause();
             }
          }
      } catch (err) {
          console.warn("Playback interrupted safely:", err);
          playPromiseRef.current = null;
      }
  };

  // --- MAIN RENDER ENGINE ---
  useEffect(() => {
    const render = () => {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        if (video && canvas) {
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            if (ctx && video.readyState >= 2) {
                if (canvas.width !== video.videoWidth) {
                    canvas.width = video.videoWidth;
                    canvas.height = video.videoHeight;
                }

                const w = canvas.width;
                const h = canvas.height;

                ctx.save();
                ctx.clearRect(0,0,w,h); 

                // --- 1. VIDEO LAYER ---
                if (mode === 'TRANSFORMATIVE') {
                    if (flipVideo) {
                        ctx.translate(w, 0);
                        ctx.scale(-1, 1);
                    }
                    if (dynamicZoom) {
                        const time = Date.now() / 1000;
                        const zoomFactor = 1.05 + Math.sin(time * 1.5) * 0.05; 
                        const dw = w * zoomFactor;
                        const dh = h * zoomFactor;
                        const dx = (w - dw) / 2;
                        const dy = (h - dh) / 2;
                        ctx.drawImage(video, dx, dy, dw, dh);
                    } else {
                        ctx.drawImage(video, 0, 0, w, h);
                    }
                    if (autoColor) {
                        ctx.globalCompositeOperation = 'overlay';
                        ctx.fillStyle = 'rgba(255, 140, 0, 0.1)'; 
                        ctx.fillRect(0, 0, w, h);
                        ctx.globalCompositeOperation = 'source-over';
                    }
                    if (flipVideo) {
                        ctx.setTransform(1, 0, 0, 1, 0, 0); 
                    }

                } else {
                    // SUB_SWAP MODE
                    ctx.drawImage(video, 0, 0, w, h);
                    
                    // MASK LOGIC (Eraser/Blur)
                    if (maskMode !== 'OFF') {
                        // Calculate coordinates based on percentage sliders
                        const bx = w * (maskX / 100);
                        const by = h * (maskY / 100);
                        const bw = w * (maskW / 100);
                        const bh = h * (maskH / 100);
                        
                        if (maskMode === 'BLUR') {
                            ctx.save();
                            ctx.filter = 'blur(25px)';
                            ctx.drawImage(video, bx, by, bw, bh, bx - 10, by - 10, bw + 20, bh + 20);
                            ctx.restore();
                            ctx.fillStyle = `rgba(0,0,0,0.4)`;
                            ctx.fillRect(bx, by, bw, bh);
                        } else if (maskMode === 'SOLID') {
                            // GEMINI ERASER (Solid Block)
                            ctx.fillStyle = `rgba(0,0,0,${maskOpacity})`;
                            ctx.fillRect(bx, by, bw, bh);
                        }
                    }
                }

                // --- 2. CHARACTER OVERLAY ---
                if (mode === 'TRANSFORMATIVE' && charImgRef.current) {
                    const cw = w * 0.2;
                    const ch = cw;
                    const cx = 20;
                    const cy = h - ch - 20;
                    ctx.save();
                    ctx.beginPath();
                    ctx.arc(cx + cw/2, cy + ch/2, cw/2, 0, Math.PI * 2);
                    ctx.clip();
                    ctx.drawImage(charImgRef.current, cx, cy, cw, ch);
                    ctx.strokeStyle = '#fff';
                    ctx.lineWidth = 5;
                    ctx.stroke();
                    ctx.restore();
                }

                // --- 3. SUBTITLE RENDERER ---
                const currentTime = video.currentTime;
                const activeSub = subtitles.find(s => currentTime >= s.startTime && currentTime <= s.endTime);

                if (activeSub) {
                    const baseSize = h * 0.045 * textSize; 
                    ctx.font = `900 ${baseSize}px 'Padauk', 'Plus Jakarta Sans', sans-serif`;
                    ctx.textAlign = 'center';
                    
                    let textX = w / 2;
                    let textY; 

                    // Positioning Logic: 
                    if (mode === 'SUB_SWAP' && maskMode !== 'OFF') {
                        // Center IN the moveable mask
                        const bx = w * (maskX / 100);
                        const by = h * (maskY / 100);
                        const bw = w * (maskW / 100);
                        const bh = h * (maskH / 100);
                        
                        textX = bx + (bw / 2);
                        ctx.textBaseline = 'middle';
                        textY = by + (bh / 2);
                    } else {
                        // Default Bottom
                        ctx.textBaseline = 'bottom';
                        textY = h - (h * 0.05); 
                    }

                    const words = activeSub.text.split(' ');
                    let line = '';
                    const lines = [];
                    const maxWidth = (mode === 'SUB_SWAP' && maskMode !== 'OFF') ? (w * (maskW/100) * 0.9) : (w * 0.9);

                    for (let n = 0; n < words.length; n++) {
                        const testLine = line + words[n] + ' ';
                        const metrics = ctx.measureText(testLine);
                        if (metrics.width > maxWidth && n > 0) {
                            lines.push(line);
                            line = words[n] + ' ';
                        } else {
                            line = testLine;
                        }
                    }
                    lines.push(line);
                    
                    // Render Loop
                    const lineHeight = baseSize * 1.35;
                    const totalBlockHeight = lines.length * lineHeight;
                    let startY = textY;
                    
                    if (mode === 'SUB_SWAP' && maskMode !== 'OFF') {
                        startY = textY - ((totalBlockHeight - lineHeight) / 2);
                    }

                    lines.forEach((l, i) => {
                         let yOffset;
                         if (mode === 'SUB_SWAP' && maskMode !== 'OFF') {
                             yOffset = startY + (i * lineHeight);
                         } else {
                             yOffset = textY - ((lines.length - 1 - i) * lineHeight);
                         }
                         
                         ctx.shadowColor = 'rgba(0,0,0,1)';
                         ctx.shadowBlur = 6;
                         ctx.shadowOffsetX = 4;
                         ctx.shadowOffsetY = 4;
                         
                         ctx.strokeStyle = 'black';
                         ctx.lineWidth = baseSize * 0.2; 
                         ctx.lineJoin = 'round';
                         ctx.strokeText(l, textX, yOffset);
                         
                         ctx.shadowColor = 'transparent';
                         ctx.shadowBlur = 0;
                         
                         if (textStyle === 'GOLD') {
                             const grad = ctx.createLinearGradient(0, yOffset - baseSize, 0, yOffset);
                             grad.addColorStop(0, '#FFF5C3'); 
                             grad.addColorStop(0.4, '#FFD700'); 
                             grad.addColorStop(1, '#DAA520'); 
                             ctx.fillStyle = grad;
                         } else if (textStyle === 'NEON') {
                             ctx.fillStyle = '#00FFFF';
                             ctx.shadowColor = '#00FFFF';
                             ctx.shadowBlur = 20;
                             ctx.fillText(l, textX, yOffset);
                             ctx.shadowBlur = 0;
                             ctx.fillStyle = '#E0FFFF'; 
                         } else {
                             ctx.fillStyle = '#FFFFFF';
                         }
                         
                         ctx.fillText(l, textX, yOffset);
                    });
                }
                
                ctx.restore();
            }
        }
        reqRef.current = requestAnimationFrame(render);
    };
    
    // --- VISIBILITY HANDLER ---
    const handleVisibilityChange = () => {
        if (document.visibilityState === 'visible') {
            if (reqRef.current) cancelAnimationFrame(reqRef.current);
            reqRef.current = requestAnimationFrame(render);
        }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    reqRef.current = requestAnimationFrame(render);
    return () => {
        cancelAnimationFrame(reqRef.current!);
        document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [subtitles, mode, flipVideo, autoColor, dynamicZoom, maskMode, textSize, textStyle, selectedChar, maskX, maskY, maskW, maskH, maskOpacity]);


  return (
    <div className="space-y-6 pb-40 animate-in fade-in duration-500 max-w-4xl mx-auto px-1">
      
      {/* API Switcher */}
      <div className="flex bg-slate-900/60 backdrop-blur-xl p-1 rounded-2xl border border-white/10 shadow-lg max-w-[280px] mx-auto overflow-hidden">
        <button onClick={() => setApiType('app')} className={`flex-1 py-2 rounded-xl font-black text-[9px] uppercase tracking-widest transition-all ${apiType === 'app' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500'}`}>APP API 🔒</button>
        <button onClick={() => setApiType('own')} className={`flex-1 py-2 rounded-xl font-black text-[9px] uppercase tracking-widest transition-all ${apiType === 'own' ? 'jewel-diamond text-blue-950 shadow-lg' : 'text-slate-500'}`}>OWN API</button>
      </div>

      {apiType === 'own' && (
        <div className="neon-glass rounded-2xl p-3 border border-white/5 space-y-2 max-w-sm mx-auto animate-in zoom-in-95">
            <input type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="Paste Private Key..." className="w-full bg-black/40 border border-white/5 rounded-xl p-2 text-xs font-bold text-white outline-none focus:ring-1 focus:ring-blue-500" />
        </div>
      )}

      {/* Main Card */}
      <div className="neon-glass rounded-[40px] p-6 md:p-8 space-y-6 border border-white/10 shadow-[0_0_60px_rgba(0,0,0,0.8)]">
        
        {/* Title & Mode Selection */}
        <div className="space-y-4">
            <div className="text-center">
                <h2 className="text-2xl font-black uppercase tracking-tighter text-white">SUB GEN <span className="text-amber-400">PRO</span></h2>
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-[0.4em]">DUAL ENGINE SYSTEM</p>
            </div>
            
            <div className="bg-black/40 p-1.5 rounded-2xl border border-white/5 flex gap-2">
                <button 
                  onClick={() => setMode('SUB_SWAP')}
                  className={`flex-1 py-4 rounded-xl flex flex-col items-center gap-1 transition-all ${mode === 'SUB_SWAP' ? 'jewel-sapphire jewel-surface text-white shadow-lg' : 'hover:bg-white/5 text-slate-500'}`}
                >
                    <span className="text-[10px] font-black uppercase tracking-widest">SUBTITLE SWAP</span>
                    <span className="text-[7px] font-bold opacity-60">BLUR & REPLACE</span>
                </button>
                <button 
                  onClick={() => setMode('TRANSFORMATIVE')}
                  className={`flex-1 py-4 rounded-xl flex flex-col items-center gap-1 transition-all ${mode === 'TRANSFORMATIVE' ? 'jewel-gold jewel-surface text-white shadow-lg' : 'hover:bg-white/5 text-slate-500'}`}
                >
                    <span className="text-[10px] font-black uppercase tracking-widest">TRANSFORMATIVE</span>
                    <span className="text-[7px] font-bold opacity-60">FAIR USE EDITION</span>
                </button>
            </div>
        </div>

        {/* Video Area */}
        {!videoSrc ? (
          <div className="relative group border-2 border-dashed border-amber-500/20 rounded-[32px] p-12 flex flex-col items-center justify-center bg-amber-500/5 hover:bg-amber-500/10 transition-all cursor-pointer">
            <input type="file" accept="video/*" onChange={handleFileChange} className="absolute inset-0 opacity-0 cursor-pointer z-10" />
            <div className="w-16 h-16 rounded-2xl bg-amber-900/40 flex items-center justify-center mb-4 shadow-xl">
               <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
            </div>
            <p className="text-[10px] font-black tracking-[0.2em] text-amber-300 uppercase">UPLOAD VIDEO</p>
          </div>
        ) : (
           <div className="space-y-6 animate-in zoom-in-95 duration-500">
              {/* Canvas Player */}
              <div className="aspect-video bg-black rounded-[24px] overflow-hidden relative shadow-2xl border border-white/10 group">
                  <video 
                    ref={videoRef} 
                    src={videoSrc} 
                    className="absolute opacity-0 pointer-events-none -z-10" 
                    playsInline 
                    crossOrigin="anonymous"
                  />
                  <canvas 
                    ref={canvasRef} 
                    className="absolute inset-0 w-full h-full object-contain"
                    style={{ zIndex: 10 }} 
                  />
                  
                  {/* PROCESSING OVERLAY */}
                  {status === 'ANALYZING' && (
                     <div className="absolute inset-0 bg-black/90 backdrop-blur-md flex flex-col items-center justify-center z-20 space-y-6">
                        <div className="space-y-4 w-64">
                            <h3 className="text-center text-xs font-black text-white uppercase tracking-widest mb-4">အခြေအနေ စစ်ဆေးရန်</h3>
                            {[
                                { step: 1, label: "Upload Video" },
                                { step: 2, label: "AI Processing" },
                                { step: 3, label: "Burmese Translation" },
                                { step: 4, label: "SRT Generation" }
                            ].map((item) => (
                                <div key={item.step} className="flex items-center gap-3">
                                    <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] font-black transition-all ${processStep >= item.step ? 'bg-blue-500 text-white shadow-[0_0_10px_#3b82f6]' : 'bg-slate-800 text-slate-500'}`}>
                                        {processStep > item.step ? '✓' : item.step}
                                    </div>
                                    <p className={`text-[10px] font-bold uppercase transition-all ${processStep >= item.step ? 'text-white' : 'text-slate-600'} ${processStep === item.step ? 'animate-pulse' : ''}`}>
                                        {item.label}
                                    </p>
                                </div>
                            ))}
                        </div>
                     </div>
                  )}

                  {status === 'BURNING' && (
                     <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center z-20">
                        <p className="text-4xl font-black text-white mb-2">{Math.round(progress)}%</p>
                        <p className="text-[10px] font-black text-rose-400 uppercase tracking-widest animate-pulse">PROCESSING VIDEO...</p>
                     </div>
                  )}
                  
                  {status === 'IDLE' && <button onClick={() => { setVideoSrc(null); setFile(null); }} className="absolute top-4 right-4 bg-black/60 hover:bg-rose-600 w-8 h-8 rounded-full flex items-center justify-center text-white transition-all z-20">×</button>}
              </div>

              {/* CONTROLS SECTION */}
              <div className="bg-white/5 rounded-[32px] p-5 space-y-5 border border-white/5">
                  <h3 className="text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1">ENGINE CONFIGURATION</h3>
                  
                  {mode === 'SUB_SWAP' ? (
                      <div className="grid grid-cols-2 gap-3 animate-in fade-in">
                          {/* Mask Mode Toggle */}
                          <button onClick={() => setMaskMode(prev => prev === 'OFF' ? 'BLUR' : prev === 'BLUR' ? 'SOLID' : 'OFF')} className={`p-3 rounded-2xl border transition-all flex flex-col items-center justify-center gap-1 ${maskMode !== 'OFF' ? 'bg-blue-600/20 border-blue-500/50 text-white' : 'bg-slate-900/50 border-white/5 text-slate-500'}`}>
                             <span className="text-[8px] font-black uppercase">ERASER MODE</span>
                             <span className={`text-[6px] font-bold ${maskMode !== 'OFF' ? 'text-blue-300' : 'text-slate-600'}`}>{maskMode === 'SOLID' ? 'GEMINI ERASER' : maskMode === 'BLUR' ? 'BLUR ACTIVE' : 'OFF'}</span>
                          </button>
                          {/* Text Style */}
                          <button onClick={() => setTextStyle(textStyle === 'GOLD' ? 'WHITE' : textStyle === 'WHITE' ? 'NEON' : 'GOLD')} className="p-3 rounded-2xl border border-white/10 bg-slate-900/50 flex flex-col items-center justify-center gap-1 hover:bg-white/5">
                             <span className="text-[8px] font-black uppercase text-slate-300">TEXT STYLE</span>
                             <span className={`text-[6px] font-bold ${textStyle === 'GOLD' ? 'text-amber-400' : textStyle === 'NEON' ? 'text-cyan-400' : 'text-white'}`}>{textStyle}</span>
                          </button>
                          
                          {/* MOVABLE MASK CONTROLS */}
                          {maskMode !== 'OFF' && (
                             <div className="col-span-2 space-y-2 bg-slate-900/40 p-3 rounded-2xl border border-white/5">
                                 <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest text-center">POSITION & SIZE (MOVE ANYWHERE)</p>
                                 <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                                     <div className="flex items-center gap-2">
                                         <span className="text-[7px] text-slate-400 w-8">POS X</span>
                                         <input type="range" min="0" max="100" value={maskX} onChange={e => setMaskX(parseInt(e.target.value))} className="flex-1 accent-blue-500 h-1 bg-white/10 rounded-lg appearance-none cursor-pointer" />
                                     </div>
                                     <div className="flex items-center gap-2">
                                         <span className="text-[7px] text-slate-400 w-8">POS Y</span>
                                         <input type="range" min="0" max="100" value={maskY} onChange={e => setMaskY(parseInt(e.target.value))} className="flex-1 accent-blue-500 h-1 bg-white/10 rounded-lg appearance-none cursor-pointer" />
                                     </div>
                                     <div className="flex items-center gap-2">
                                         <span className="text-[7px] text-slate-400 w-8">WIDTH</span>
                                         <input type="range" min="10" max="100" value={maskW} onChange={e => setMaskW(parseInt(e.target.value))} className="flex-1 accent-emerald-500 h-1 bg-white/10 rounded-lg appearance-none cursor-pointer" />
                                     </div>
                                     <div className="flex items-center gap-2">
                                         <span className="text-[7px] text-slate-400 w-8">HEIGHT</span>
                                         <input type="range" min="5" max="50" value={maskH} onChange={e => setMaskH(parseInt(e.target.value))} className="flex-1 accent-emerald-500 h-1 bg-white/10 rounded-lg appearance-none cursor-pointer" />
                                     </div>
                                 </div>
                             </div>
                          )}

                          {/* BG Opacity Slider */}
                           <div className="col-span-2 bg-slate-900/50 p-3 rounded-2xl border border-white/5 flex items-center gap-3">
                              <span className="text-[8px] font-black text-slate-400 uppercase w-16">BG OPACITY</span>
                              <input type="range" min="0" max="1" step="0.05" value={maskOpacity} onChange={e => setMaskOpacity(parseFloat(e.target.value))} className="flex-1 accent-purple-500 h-1 bg-white/10 rounded-lg appearance-none cursor-pointer" />
                              <span className="text-[8px] font-black text-white w-6">{Math.round(maskOpacity * 100)}%</span>
                          </div>

                          {/* Text Size Slider */}
                          <div className="col-span-2 bg-slate-900/50 p-3 rounded-2xl border border-white/5 flex items-center gap-3">
                              <span className="text-[8px] font-black text-slate-400 uppercase w-16">TEXT SIZE</span>
                              <input type="range" min="0.5" max="1.5" step="0.1" value={textSize} onChange={e => setTextSize(parseFloat(e.target.value))} className="flex-1 accent-amber-500 h-1 bg-white/10 rounded-lg appearance-none cursor-pointer" />
                          </div>
                      </div>
                  ) : (
                      <div className="space-y-4 animate-in fade-in">
                          {/* Transform Toggles */}
                          <div className="grid grid-cols-3 gap-2">
                              <button onClick={() => setFlipVideo(!flipVideo)} className={`p-3 rounded-xl border transition-all flex flex-col items-center gap-1 ${flipVideo ? 'bg-emerald-600/20 border-emerald-500 text-white' : 'bg-slate-900 border-white/5 text-slate-500'}`}>
                                  <span className="text-[7px] font-black uppercase">FLIP VIDEO</span>
                              </button>
                              <button onClick={() => setAutoColor(!autoColor)} className={`p-3 rounded-xl border transition-all flex flex-col items-center gap-1 ${autoColor ? 'bg-purple-600/20 border-purple-500 text-white' : 'bg-slate-900 border-white/5 text-slate-500'}`}>
                                  <span className="text-[7px] font-black uppercase">AUTO COLOR</span>
                              </button>
                              <button onClick={() => setDynamicZoom(!dynamicZoom)} className={`p-3 rounded-xl border transition-all flex flex-col items-center gap-1 ${dynamicZoom ? 'bg-amber-600/20 border-amber-500 text-white' : 'bg-slate-900 border-white/5 text-slate-500'}`}>
                                  <span className="text-[7px] font-black uppercase">FREE ZOOM</span>
                              </button>
                          </div>
                          
                          {/* Character Selector */}
                          <div className="space-y-2">
                              <label className="text-[8px] font-black text-slate-500 uppercase ml-1">OVERLAY CHARACTER</label>
                              <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
                                  {CHARACTERS.map(c => (
                                      <button key={c.id} onClick={() => setSelectedChar(c.id)} className={`relative shrink-0 w-12 h-12 rounded-full border-2 overflow-hidden transition-all ${selectedChar === c.id ? 'border-amber-400 scale-110 shadow-lg' : 'border-white/10 opacity-60'}`}>
                                          {c.id === 'none' ? <div className="w-full h-full bg-slate-800 flex items-center justify-center text-[6px] text-white">NONE</div> : <img src={c.img} className="w-full h-full object-cover" />}
                                      </button>
                                  ))}
                              </div>
                          </div>
                      </div>
                  )}
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {status === 'IDLE' && (
                      <button 
                        onClick={handleAnalyze} 
                        className="w-full py-5 rounded-[24px] jewel-sapphire jewel-surface text-white font-black text-xs uppercase tracking-[0.2em] shadow-xl active:scale-95 transition-all md:col-span-2"
                      >
                         START AI PROCESSING
                      </button>
                  )}
                  
                  {status === 'READY' && (
                      <>
                        <button 
                           onClick={safePlay} 
                           className="py-4 rounded-[24px] bg-slate-800 border border-white/5 text-white font-black text-[10px] uppercase tracking-widest hover:bg-slate-700 transition-all"
                        >
                           PREVIEW PLAY (WITH AUDIO)
                        </button>
                        <button 
                           onClick={handleBurnAndDownload} 
                           className="py-4 rounded-[24px] jewel-gold jewel-surface text-white font-black text-[10px] uppercase tracking-widest shadow-xl active:scale-95 transition-all"
                        >
                           DOWNLOAD {mode === 'SUB_SWAP' ? 'SUBTITLED' : 'TRANSFORMED'} VIDEO
                        </button>
                      </>
                  )}
              </div>
           </div>
        )}
      </div>
    </div>
  );
};

export default SubGenView;
