import React, { useState, useEffect } from 'react';
import { translateText } from './geminiService';
import { db } from './supabaseService';
import { ToolConfig } from './types';

const LANGUAGES = [
  "BURMESE", "ENGLISH", "JAPANESE", "KOREAN", "CHINESE (SIMPLIFIED)", 
  "CHINESE (TRADITIONAL)", "THAI", "VIETNAMESE", "HINDI", "INDONESIAN", 
  "MALAY", "FRENCH", "GERMAN", "SPANISH", "ITALIAN", "RUSSIAN", 
  "PORTUGUESE", "ARABIC", "TURKISH", "BENGALI", "PUNJABI", "TELUGU", 
  "MARATHI", "TAMIL", "URDU", "GUJARATI", "KANNADA", "MALAYALAM", 
  "FILIPINO", "KHMER", "LAO", "AFRIKAANS", "ALBANIAN", "AMHARIC", 
  "ARMENIAN", "AZERBAIJANI", "BASQUE", "BELARUSIAN", "BOSNIAN", 
  "BULGARIAN", "CATALAN", "CROATIAN", "CZECH", "DANISH", "DUTCH", 
  "ESTONIAN", "FINNISH", "GALICIAN", "GEORGIAN", "GREEK", "HEBREW", 
  "HUNGARIAN", "ICELANDIC", "IRISH", "KAZAKH", "KYRGYZ", "LATVIAN", 
  "LITHUANIAN", "MACEDONIAN", "MALAGASY", "MALTESE", "MONGOLIAN", 
  "NEPALI", "NORWEGIAN", "PERSIAN", "POLISH", "ROMANIAN", "SERBIAN", 
  "SINHALA", "SLOVAK", "SLOVENIAN", "SOMALI", "SWAHILI", "SWEDISH", 
  "TAJIK", "UKRAINIAN", "UZBEK", "ZULU", "XHOSA", "YORUBA", "IGBO"
];

const SrtTranslatorView: React.FC = () => {
  const [apiType, setApiType] = useState<'app' | 'own'>('app');
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('master_srt_api_key') || '');
  const [fileContent, setFileContent] = useState<string>('');
  const [fileName, setFileName] = useState<string>('');
  const [targetLang, setTargetLang] = useState('BURMESE');
  const [dualMode, setDualMode] = useState(false);
  const [selectedTier, setSelectedTier] = useState<number>(600);
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [translated, setTranslated] = useState('');
  const [toolConfig, setToolConfig] = useState<ToolConfig | null>(null);

  useEffect(() => {
    localStorage.setItem('master_srt_api_key', apiKey);
  }, [apiKey]);

  useEffect(() => {
    const loadConfig = async () => {
      const configs = await db.getToolConfigs();
      const srtConf = configs.find(c => c.id === 'srt_sub');
      if (srtConf) setToolConfig(srtConf);
    };
    loadConfig();
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      if (file.size > 1024 * 1024 * 1024) {
          alert("File size exceeds 1GB limit.");
          return;
      }
      setFileName(file.name);
      const reader = new FileReader();
      reader.onload = (event) => {
        setFileContent(event.target?.result as string);
        setTranslated('');
        setProgress(0);
      };
      reader.readAsText(file);
    }
  };

  const handleTranslate = async () => {
    if (!fileContent) return;
    if (apiType === 'own' && !apiKey.trim()) {
      alert("Please enter your Private API Key first.");
      return;
    }

    setLoading(true);
    setTranslated('');
    setProgress(0);

    try {
      const blocks = fileContent.split(/\r?\n\r?\n/).filter(b => b.trim().length > 0);
      const chunkSize = 40; 
      let finalResult = "";
      const totalSteps = Math.ceil(blocks.length / chunkSize);

      for (let i = 0; i < blocks.length; i += chunkSize) {
        const chunk = blocks.slice(i, i + chunkSize).join("\n\n");
        const currentStep = Math.floor(i / chunkSize) + 1;
        let instruction = `Task: Translate the following SRT subtitle block to ${targetLang}. 
        STRICT RULES:
        1. DO NOT CHANGE the indices (numbers) or the timestamps.
        2. ${dualMode ? 'Format: ORIGINAL line first, then TRANSLATED line on the next line.' : 'Format: Replace original text with translated text only.'}
        3. Only output the SRT content, no explanations.`;
        const prompt = `${instruction}\n\nCONTENT:\n${chunk}`;
        const partialResult = await translateText(prompt, targetLang, apiType === 'own' ? apiKey : undefined);
        if (partialResult) {
          finalResult += partialResult.trim() + "\n\n";
          setProgress(Math.round((currentStep / totalSteps) * 100));
        } else {
          throw new Error(`Engine failed at block sequence ${currentStep}`);
        }
      }
      setTranslated(finalResult.trim());
    } catch (e: any) {
      console.error(e);
      alert(`Scaling Error: ${e.message || "Engine timeout."}`);
    } finally {
      setLoading(false);
    }
  };

  const lineCount = fileContent ? fileContent.split(/\d+\n\d{2}:\d{2}:\d{2},\d{3}/).length - 1 : 0;

  // Formatting for Dynamic Text
  const defaultHowTo = ["၁။ ဘာသာပြန်မယ့် .srt file ကိုထည့်ပါ။", "၂။ စာကြောင်းရေ စစ်ဆေးပါ။ (1GB အထိ လက်ခံသည်)", "၃။ Credit ရွေးပါ။", "၄။ Target Language ရွေးပါ။", "၅။ စထုတ်နိုင်ပါပြီ။ (နာရီဝက်စာ ဖိုင်များအတွက် Batch Process သုံးပါသည်)"];
  const dynamicHowTo = toolConfig?.howToUseMy ? toolConfig.howToUseMy.split('\n').filter(s => s.trim()) : defaultHowTo;

  const defaultTips = ["! စာကြောင်းရေ ၆၀၀၀ ထက်ကျော်သော .srt file များကိုခွဲထုတ်ရန်မလိုတော့ပါ။ AI မှ Auto-Batching လုပ်ဆောင်ပေးပါမည်။", "! ဖိုင်အကြီးကြီးများတွင် ခဏစောင့်ပေးပါ။ Progress Bar မှာ တိုးနေလျှင် AI အလုပ်လုပ်နေခြင်းဖြစ်ပါသည်။", "! History တွေအရမ်းများလာရင်ဖျက်ပေးပါ။"];
  const dynamicTips = toolConfig?.proTipsMy ? toolConfig.proTipsMy.split('\n').filter(s => s.trim()) : defaultTips;

  return (
    <div className="space-y-6 pb-40 animate-in fade-in slide-in-from-bottom-2 duration-700 max-w-2xl mx-auto px-1">
      
      <div className="bg-slate-900/60 backdrop-blur-3xl p-1.5 rounded-[24px] border border-white/10 shadow-[0_20px_50px_rgba(0,0,0,0.5)] flex gap-2">
        <button onClick={() => setApiType('app')} className={`flex-1 py-4 rounded-xl font-black text-[10px] uppercase tracking-[0.2em] transition-all flex items-center justify-center gap-2 ${apiType === 'app' ? 'jewel-sapphire jewel-surface text-white shadow-[0_0_20px_rgba(37,99,235,0.4)]' : 'text-slate-500 hover:text-slate-300'}`}>APP API <span className="text-[10px]">🔒</span></button>
        <button onClick={() => setApiType('own')} className={`flex-1 py-4 rounded-xl font-black text-[10px] uppercase tracking-[0.2em] transition-all flex items-center justify-center gap-2 ${apiType === 'own' ? 'jewel-sapphire jewel-surface text-white shadow-[0_0_20px_rgba(37,99,235,0.4)]' : 'text-slate-500 hover:text-slate-300'}`}>OWN API <span className="text-[10px]">🔒</span></button>
      </div>

      <div className="neon-glass rounded-[28px] p-6 flex justify-between items-center border border-white/5 shadow-xl">
          <div className="space-y-1">
              <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest">APP QUOTA (TODAY)</p>
              <p className="text-xl font-black text-rose-500 drop-shadow-[0_0_10px_rgba(244,63,94,0.4)] font-mono">0 / 0 Used</p>
          </div>
          <div className="text-right space-y-1">
              <p className="text-[8px] font-black text-slate-500 uppercase tracking-widest">STATUS CLASS</p>
              <p className="text-[11px] font-black text-blue-300 uppercase tracking-widest glow-text">GUEST MODE</p>
          </div>
      </div>

      {apiType === 'own' && (
        <div className="neon-glass rounded-[24px] p-4 border border-emerald-500/20 space-y-2 animate-in zoom-in-95 duration-300">
            <h4 className="text-[9px] font-black text-emerald-400 uppercase tracking-widest ml-1">GEMINI PRIVATE KEY</h4>
            <input type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="Paste AI Studio Key Here..." className="w-full bg-black/50 border border-white/5 rounded-xl p-4 text-xs font-bold text-white outline-none focus:ring-1 focus:ring-emerald-500 transition-all shadow-inner" />
        </div>
      )}

      {/* RAINBOW NEON INTERFACE BOX */}
      <div className="neon-glass rainbow-neon-frame rounded-[48px] p-8 space-y-8 relative overflow-hidden">
        <h2 className="text-xl font-black uppercase tracking-[0.4em] text-emerald-400 text-center">{toolConfig?.nameMy || 'SRT'} <span className="text-white">TRANSLATOR</span></h2>
        
        {!fileContent ? (
          <div className="relative group border-2 border-dashed border-emerald-500/20 rounded-[32px] p-20 flex flex-col items-center justify-center bg-emerald-500/5 hover:bg-emerald-500/10 transition-all cursor-pointer shadow-inner">
            <input type="file" accept=".srt" onChange={handleFileChange} className="absolute inset-0 opacity-0 cursor-pointer z-10" />
            <div className="w-16 h-16 rounded-3xl bg-slate-900 border border-white/10 flex items-center justify-center mb-6 shadow-2xl group-hover:scale-110 transition-transform">
               <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-emerald-500"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg>
            </div>
            <p className="text-[11px] font-black tracking-[0.5em] text-slate-300 uppercase group-hover:text-emerald-400 transition-colors">SELECT .SRT FILE</p>
          </div>
        ) : (
          <div className="space-y-6 animate-in zoom-in-95 duration-300">
            <div className="bg-white/5 border border-white/10 rounded-[24px] p-5 flex items-center justify-between shadow-inner">
                <div className="min-w-0 pr-4">
                    <p className="text-xs font-black text-white truncate uppercase">{fileName}</p>
                    <p className="text-[8px] font-bold text-emerald-500 uppercase tracking-widest mt-1">{Math.round(lineCount)} BLOCKS DETECTED</p>
                </div>
                <button onClick={() => {setFileContent(''); setFileName(''); setTranslated(''); setProgress(0);}} className="w-10 h-10 flex items-center justify-center bg-rose-500/10 hover:bg-rose-500 rounded-xl text-rose-500 hover:text-white transition-all shadow-lg group">×</button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-1">TARGET LANGUAGE</label>
                <select value={targetLang} onChange={(e) => setTargetLang(e.target.value)} className="w-full bg-[#0a0f1d] border border-white/10 rounded-2xl p-4 text-[11px] font-black text-white uppercase outline-none focus:ring-1 focus:ring-emerald-500 shadow-xl appearance-none cursor-pointer">
                  {LANGUAGES.map(l => <option key={l} value={l} className="bg-slate-900">{l}</option>)}
                </select>
              </div>
              <div className="space-y-2">
                <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-1">DUAL SUBTITLE MODE</label>
                <button onClick={() => setDualMode(!dualMode)} className={`w-full p-4 rounded-2xl border transition-all flex justify-between items-center ${dualMode ? 'bg-emerald-500/10 border-emerald-500/50 text-white shadow-inner' : 'bg-white/5 border-white/5 text-slate-500'}`}>
                    <span className="text-[10px] font-black uppercase">DUAL-SUB (2 LINES)</span>
                    <div className={`w-8 h-4 rounded-full p-0.5 transition-all duration-300 shadow-inner ${dualMode ? 'bg-emerald-500' : 'bg-slate-800'}`}><div className={`w-3 h-3 rounded-full bg-white transition-transform duration-300 ${dualMode ? 'translate-x-4' : 'translate-x-0'}`}></div></div>
                </button>
              </div>
            </div>

            <div className="space-y-2">
                <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-1">SELECT CREDIT TIER (SCALING)</label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                    {[600, 1200, 1800, 2400].map((v) => (
                        <button key={v} onClick={() => setSelectedTier(v)} className={`py-3 rounded-xl border flex flex-col items-center justify-center transition-all ${selectedTier === v ? 'jewel-emerald border-transparent text-white shadow-xl scale-105 ring-1 ring-white/20' : 'bg-slate-900/60 border-white/5 text-slate-500 hover:text-slate-300'}`}>
                            <span className="text-[9px] font-black uppercase tracking-tight">{v} BLOCKS</span>
                            <span className={`text-[8px] font-black mt-0.5 ${selectedTier === v ? 'text-white/80' : 'text-slate-600'}`}>{Math.round(v/150)} CRD</span>
                        </button>
                    ))}
                </div>
            </div>

            {loading && (
              <div className="space-y-2 animate-in fade-in duration-300">
                <div className="flex justify-between items-end px-1">
                   <div className="flex items-center gap-2"><div className="w-1.5 h-1.5 bg-blue-500 rounded-full animate-ping"></div><span className="text-[8px] font-black text-blue-400 uppercase tracking-widest">Processing Large File...</span></div>
                   <span className="text-[10px] font-black text-white">{progress}%</span>
                </div>
                <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden shadow-inner border border-white/5">
                  <div className="h-full bg-gradient-to-r from-blue-600 to-cyan-400 transition-all duration-700 shadow-[0_0_15px_#3b82f6]" style={{ width: `${progress}%` }}></div>
                </div>
              </div>
            )}

            <button disabled={loading || !fileContent} onClick={handleTranslate} className={`w-full py-5 rounded-[28px] font-black text-xs uppercase tracking-[0.4em] transition-all shadow-3xl active:scale-95 disabled:opacity-20 flex items-center justify-center gap-3 ${loading ? 'bg-slate-800 text-slate-600' : 'jewel-emerald jewel-surface text-white border border-white/20 hover:brightness-110'}`}>
                {loading ? 'SCALING AI PROCESSING...' : 'START HIGH-SCALE TRANSLATION'}
            </button>
          </div>
        )}
      </div>

      {/* DYNAMIC HOW TO USE */}
      <div className="neon-glass rounded-[40px] p-10 space-y-6 border border-white/5 shadow-2xl relative overflow-hidden group">
          <div className="absolute top-0 left-0 w-1.5 h-full bg-blue-500 group-hover:w-2 transition-all"></div>
          <h3 className="text-lg font-black text-white uppercase tracking-tighter flex items-center gap-3"><div className="w-1.5 h-6 bg-blue-500 rounded-full"></div> HOW TO USE</h3>
          <div className="space-y-4">
              <p className="text-[12px] font-bold text-blue-200 bg-blue-500/5 p-4 rounded-xl border border-blue-500/10 italic">"စာတန်းထိုး SRT File တွေကို ဘာသာပြန်ပေးတဲ့ Tool"</p>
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

      {/* RESULT OUTPUT */}
      {translated && (
        <div className="animate-in fade-in zoom-in-95 duration-500 space-y-4 pt-4">
           <div className="flex justify-between items-center px-4">
              <h3 className="text-[9px] font-black text-emerald-500 uppercase tracking-widest flex items-center gap-2"><div className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_10px_#10b981]"></div> TRANSLATED SRT RESULT</h3>
              <button onClick={() => {navigator.clipboard.writeText(translated); alert("Copied!");}} className="text-[9px] font-black text-slate-400 hover:text-white uppercase tracking-widest">COPY</button>
           </div>
           <div className="p-8 bg-[#020617] rounded-[40px] border border-emerald-500/20 shadow-3xl max-h-[400px] overflow-y-auto custom-scrollbar group relative">
              <pre className="text-[11px] leading-relaxed font-mono text-emerald-100/60 whitespace-pre-wrap relative z-10">{translated}</pre>
           </div>
           {/* Fix: added missing url definition using URL.createObjectURL */}
           <button onClick={() => { const blob = new Blob([translated], { type: 'text/plain' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `PRO_SRT_${fileName || 'translated.srt'}`; a.click(); URL.revokeObjectURL(url); }} className="w-full py-6 rounded-[28px] jewel-emerald jewel-surface text-white font-black text-xs uppercase tracking-[0.3em] shadow-3xl active:scale-95 transition-all border border-white/20">DOWNLOAD .SRT FILE</button>
        </div>
      )}
    </div>
  );
};

export default SrtTranslatorView;