
import React, { useState, useEffect } from 'react';
import { transcribeAudio } from './geminiService';
import { db } from './supabaseService';
import { ToolConfig } from './types';

const LANGUAGES = ["BURMESE", "ENGLISH", "JAPANESE", "KOREAN", "THAI"];

const TranscriptionView: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [transcript, setTranscript] = useState('');
  const [loading, setLoading] = useState(false);
  const [targetLang, setTargetLang] = useState('BURMESE');
  const [toolConfig, setToolConfig] = useState<ToolConfig | null>(null);

  useEffect(() => {
    const loadConfig = async () => {
      const configs = await db.getToolConfigs();
      const conf = configs.find(c => c.id === 'transcribe');
      if (conf) setToolConfig(conf);
    };
    loadConfig();
  }, []);

  const toBase64 = (file: File): Promise<string> => 
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
          const res = reader.result as string;
          if (res) resolve(res.split(',')[1]);
          else reject(new Error("File read returned null"));
      };
      reader.onerror = error => reject(error);
    });

  const handleTranscribe = async () => {
    if (!file) return;
    setLoading(true);
    try {
      const base64 = await toBase64(file);
      const result = await transcribeAudio(base64, file.type, targetLang);
      setTranscript(result || 'No transcript available.');
    } catch (error) {
      alert('Error during transcription. Ensure the file is not too large.');
    } finally {
      setLoading(false);
    }
  };

  const dynamicHowTo = toolConfig?.howToUseMy ? toolConfig.howToUseMy.split('\n').filter(s => s.trim()) : ["၁။ ဗီဒီယို သို့မဟုတ် အသံဖိုင် တင်ပါ။", "၂။ ဘာသာစကားရွေးပါ။", "၃။ စတင်ပါ။"];
  const dynamicTips = toolConfig?.proTipsMy ? toolConfig.proTipsMy.split('\n').filter(s => s.trim()) : ["! ဖိုင်အရွယ်အစား ၁၀၀ မီဂါဘိုက်ထက် မကျော်ပါစေနှင့်။"];

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500 pb-24 px-1 max-w-2xl mx-auto">
      <div className="neon-glass rainbow-neon-frame rounded-[40px] p-8 space-y-6 border border-white/10 shadow-3xl relative overflow-hidden">
        <h2 className="text-xl font-black uppercase tracking-tighter text-blue-400 text-center">{toolConfig?.nameMy || 'TRANSCRIBE'} <span className="text-white">MEDIA</span></h2>
        
        {!file && !transcript ? (
          <div className="relative group border-2 border-dashed border-blue-500/20 rounded-[32px] p-20 flex flex-col items-center justify-center bg-blue-500/2 hover:bg-blue-500/5 transition-all cursor-pointer">
            <input type="file" accept="audio/*,video/*" onChange={(e) => setFile(e.target.files?.[0] || null)} className="absolute inset-0 opacity-0 cursor-pointer z-10" />
            <div className="w-16 h-16 rounded-3xl bg-slate-900 border border-white/10 text-blue-600 flex items-center justify-center mb-6 shadow-2xl group-hover:scale-110 transition-transform">
                 <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><circle cx="12" cy="12" r="10"/><path d="m8 12 4 4 4-4"/><path d="M12 8v8"/></svg>
            </div>
            <p className="text-[11px] font-black tracking-[0.5em] text-blue-200 uppercase">SELECT VIDEO OR AUDIO</p>
          </div>
        ) : file && !transcript ? (
          <div className="space-y-6 animate-in zoom-in-95">
            <div className="bg-white/5 border border-blue-500/20 rounded-[24px] p-5 text-center shadow-inner">
                <p className="text-xs font-black text-white truncate uppercase">{file.name}</p>
            </div>
            <div className="flex justify-between items-center px-1">
                <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest">OUTPUT LANGUAGE</label>
                <select value={targetLang} onChange={(e) => setTargetLang(e.target.value)} className="bg-[#0a0f1d] border border-white/10 rounded-xl px-4 py-2 text-[10px] font-black text-white outline-none focus:ring-1 focus:ring-blue-500 shadow-xl">
                  {LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
                </select>
            </div>
            <button onClick={handleTranscribe} disabled={loading} className="w-full py-5 rounded-[28px] jewel-sapphire jewel-surface text-white font-black text-xs uppercase tracking-[0.4em] shadow-3xl active:scale-95 transition-all">
                {loading ? 'AI IS PROCESSING...' : 'START TRANSCRIBING'}
            </button>
            <button onClick={() => setFile(null)} className="w-full py-2 text-[9px] font-black text-slate-600 hover:text-rose-500 uppercase transition-colors tracking-widest">Cancel Upload</button>
          </div>
        ) : (
          <div className="space-y-4 animate-in fade-in">
            <div className="flex justify-between items-center px-1">
              <p className="text-[9px] font-black text-blue-400 uppercase tracking-widest flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div> RESULT ({targetLang})</p>
              <button onClick={() => setTranscript('')} className="text-[9px] font-black text-rose-500 uppercase hover:text-white transition-colors">START NEW</button>
            </div>
            <div className="p-8 bg-black/60 rounded-[36px] border border-blue-500/10 max-h-[400px] overflow-y-auto custom-scrollbar shadow-inner group">
              <p className="text-sm font-medium leading-relaxed text-white whitespace-pre-wrap">{transcript}</p>
            </div>
            <button onClick={() => {navigator.clipboard.writeText(transcript); alert("Copied!");}} className="w-full py-4 rounded-2xl bg-white/5 border border-white/10 text-white font-black text-[10px] uppercase tracking-widest hover:bg-white/10">COPY TRANSCRIPT</button>
          </div>
        )}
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
};

export default TranscriptionView;
