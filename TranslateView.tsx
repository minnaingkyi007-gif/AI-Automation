
import React, { useState, useEffect } from 'react';
import { translateText } from './geminiService';
import { db } from './supabaseService';
import { ToolConfig } from './types';
import { GoogleGenAI } from "@google/genai";

type TranslationType = 'PURE' | 'DEEP' | 'HOOKS';
const LANGUAGES = ["BURMESE", "ENGLISH", "JAPANESE", "KOREAN", "THAI", "CHINESE", "FRENCH", "GERMAN"];

const TranslateView: React.FC = () => {
  const [text, setText] = useState('');
  const [targetLang, setTargetLang] = useState('BURMESE');
  const [transType, setTransType] = useState<TranslationType>('PURE');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState('');
  const [toolConfig, setToolConfig] = useState<ToolConfig | null>(null);

  useEffect(() => {
    const loadConfig = async () => {
      const configs = await db.getToolConfigs();
      const conf = configs.find(c => c.id === 'translate');
      if (conf) setToolConfig(conf);
    };
    loadConfig();
  }, []);

  const handleTranslate = async () => {
    if (!text.trim()) return;
    setLoading(true);
    try {
      const response = await translateText(`${text}\n\nTask: ${transType} translation to ${targetLang}.`, targetLang);
      setResult(response || '');
    } catch (e: any) {
      alert(`Error: ${e.message || "Failed to translate."}`);
    } finally {
      setLoading(false);
    }
  };

  const dynamicHowTo = toolConfig?.howToUseMy ? toolConfig.howToUseMy.split('\n').filter(s => s.trim()) : ["၁။ စာသားထည့်ပါ။", "၂။ ဘာသာစကားရွေးပါ။", "၃။ Start ကိုနှိပ်ပါ။"];
  const dynamicTips = toolConfig?.proTipsMy ? toolConfig.proTipsMy.split('\n').filter(s => s.trim()) : ["! စာလုံးရေ ၃၀၀၀၀ ထက်မကျော်ပါစေနှင့်။"];

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500 pb-24 px-1 max-w-2xl mx-auto">
      <div className="neon-glass rainbow-neon-frame rounded-[40px] p-8 space-y-6 border border-white/10 shadow-3xl relative overflow-hidden">
        <h2 className="text-xl font-black uppercase tracking-tighter text-indigo-400 text-center">{toolConfig?.nameMy || 'AI'} <span className="text-white">TRANSLATOR</span></h2>
        
        <div className="space-y-2">
            <label className="text-[9px] font-black text-indigo-200 uppercase tracking-widest block ml-1">SOURCE CONTENT</label>
            <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste content here..." className="w-full h-40 bg-black/40 border border-white/5 rounded-[32px] p-5 text-sm font-bold text-white resize-none outline-none focus:border-indigo-500/50 shadow-inner" />
        </div>
        
        <div className="flex justify-between items-center px-1">
            <label className="text-[9px] font-black text-indigo-200 uppercase tracking-widest">TARGET LANGUAGE</label>
            <select value={targetLang} onChange={(e) => setTargetLang(e.target.value)} className="bg-[#0a0f1d] border border-white/10 rounded-xl px-4 py-2 text-[10px] font-black text-white outline-none focus:ring-1 focus:ring-blue-500 shadow-xl">
              {LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
            </select>
        </div>

        <div className="grid grid-cols-3 gap-2">
            {(['PURE', 'DEEP', 'HOOKS'] as TranslationType[]).map(t => (
                <button key={t} onClick={() => setTransType(t)} className={`py-3 rounded-xl text-[8px] font-black border transition-all ${transType === t ? 'jewel-sapphire jewel-surface text-white border-transparent shadow-lg' : 'bg-black/30 border-white/5 text-slate-500 hover:text-slate-300'}`}>{t}</button>
            ))}
        </div>

        <button onClick={handleTranslate} disabled={loading || !text.trim()} className="w-full py-5 rounded-[28px] jewel-sapphire jewel-surface text-white font-black text-xs uppercase tracking-[0.4em] shadow-3xl active:scale-95 transition-all">
          {loading ? 'AI IS PROCESSING...' : 'START ELITE TRANSLATION'}
        </button>
      </div>

      {result && (
        <div className="animate-in fade-in zoom-in-95 duration-500 space-y-4">
           <div className="flex justify-between items-center px-4">
              <h3 className="text-[9px] font-black text-blue-400 uppercase tracking-widest flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-blue-500 shadow-[0_0_10px_#3b82f6]"></div> TRANSLATION RESULT</h3>
              <button onClick={() => {navigator.clipboard.writeText(result); alert("Copied!");}} className="text-[9px] font-black text-slate-400 hover:text-white uppercase">COPY</button>
           </div>
           <div className="p-8 bg-[#0f172a] rounded-[40px] border border-indigo-500/20 shadow-3xl text-white relative group">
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
};

export default TranslateView;
