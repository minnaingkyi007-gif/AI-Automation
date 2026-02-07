
import React, { useState, useEffect } from 'react';
import { generateStory, generateThumbnail } from './geminiService';
import { db } from './supabaseService';
import { ToolConfig } from './types';

export default function CreatorView() {
  const [topic, setTopic] = useState('');
  const [result, setResult] = useState('');
  const [img, setImg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [toolConfig, setToolConfig] = useState<ToolConfig | null>(null);

  useEffect(() => {
    const loadConfig = async () => {
      const configs = await db.getToolConfigs();
      const conf = configs.find(c => c.id === 'creator');
      if (conf) setToolConfig(conf);
    };
    loadConfig();
  }, []);

  const handleGenerate = async () => {
    if (!topic) return; setLoading(true);
    try {
      const res = await generateStory(`Write a viral video script about: ${topic}`);
      setResult(res || '');
      const thumb = await generateThumbnail(`Cinematic YouTube thumbnail for: ${topic}`);
      if (thumb) setImg(thumb);
    } catch { alert("Failed"); } finally { setLoading(false); }
  };

  const dynamicHowTo = toolConfig?.howToUseMy ? toolConfig.howToUseMy.split('\n').filter(s => s.trim()) : ["၁။ အကြောင်းအရာထည့်ပါ။", "၂။ AI ကို ဖန်တီးခိုင်းပါ။"];
  const dynamicTips = toolConfig?.proTipsMy ? toolConfig.proTipsMy.split('\n').filter(s => s.trim()) : ["! စိတ်ကူးသစ်များအတွက် topic ကို တိကျစွာ ရေးပေးပါ။"];

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-24 px-1 max-w-2xl mx-auto">
      <div className="neon-glass rainbow-neon-frame rounded-[40px] p-8 space-y-6 border border-white/10 shadow-3xl relative overflow-hidden">
        <h2 className="text-xl font-black text-white text-center uppercase tracking-tighter">{toolConfig?.nameMy || 'CREATOR'} <span className="text-blue-400">MASTER</span></h2>
        
        <div className="space-y-2">
            <label className="text-[9px] font-black text-blue-200 uppercase tracking-widest block ml-1">CONTENT TOPIC</label>
            <textarea value={topic} onChange={e => setTopic(e.target.value)} placeholder="What do you want to create today?..." className="w-full h-32 bg-black/40 border border-white/5 rounded-[32px] p-6 text-sm font-bold text-white resize-none outline-none focus:border-blue-500/50 shadow-inner" />
        </div>

        <button disabled={loading || !topic} onClick={handleGenerate} className="w-full py-5 rounded-[28px] jewel-gold jewel-surface text-white font-black text-xs uppercase tracking-[0.4em] shadow-3xl active:scale-95 transition-all">
            {loading ? 'AI IS COMPOSING...' : 'START ELITE CREATION'}
        </button>
      </div>

      {img && (
        <div className="animate-in zoom-in-95 duration-700">
            <div className="relative rounded-[40px] overflow-hidden border-2 border-blue-500/20 shadow-4xl group">
                <img src={img} className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105" alt="AI Generated" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent opacity-60"></div>
            </div>
        </div>
      )}

      {result && (
        <div className="animate-in fade-in zoom-in-95 duration-500 space-y-4">
            <div className="flex justify-between items-center px-4">
                <h3 className="text-[9px] font-black text-amber-400 uppercase tracking-widest flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-amber-500"></div> SCRIPT OUTPUT</h3>
                <button onClick={() => {navigator.clipboard.writeText(result); alert("Copied!");}} className="text-[9px] font-black text-slate-400 hover:text-white uppercase">COPY</button>
            </div>
            <div className="p-8 bg-black/80 rounded-[40px] border border-white/5 shadow-3xl text-white relative">
                <p className="text-[13px] leading-loose font-medium whitespace-pre-wrap">{result}</p>
            </div>
        </div>
      )}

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
