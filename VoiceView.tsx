
import React, { useState, useEffect, useRef } from 'react';
import { generateSpeech, playPCM } from './geminiService';
import { db } from './supabaseService';
import { ToolConfig } from './types';

interface HistoryItem {
  id: string;
  text: string;
  voice: string;
  audio: string;
  timestamp: number;
}

const VoiceView: React.FC = () => {
  const [text, setText] = useState('');
  const [voiceName, setVoiceName] = useState('PUCK'); 
  const [loading, setLoading] = useState(false);
  const [toolConfig, setToolConfig] = useState<ToolConfig | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>(() => {
    try {
      const saved = localStorage.getItem('master_voice_history_v2');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });

  useEffect(() => {
    const loadConfig = async () => {
      const configs = await db.getToolConfigs();
      const conf = configs.find(c => c.id === 'aivoice');
      if (conf) setToolConfig(conf);
    };
    loadConfig();
  }, []);

  const voices = [
    { name: 'PUCK', gender: 'MALE', value: 'Puck', color: 'from-orange-500 to-amber-600' },
    { name: 'KORE', gender: 'FEMALE', value: 'Kore', color: 'from-pink-500 to-rose-600' },
    { name: 'CHARON', gender: 'MALE', value: 'Charon', color: 'from-slate-600 to-slate-800' },
    { name: 'FENRIR', gender: 'MALE', value: 'Fenrir', color: 'from-indigo-500 to-blue-700' },
    { name: 'ZEPHYR', gender: 'FEMALE', value: 'Zephyr', color: 'from-emerald-500 to-teal-700' },
  ];

  const handleGenerate = async () => {
    if (!text.trim()) return;
    setLoading(true);
    try {
      const selectedVoiceObj = voices.find(v => v.name === voiceName) || voices[0];
      const pcmData = await generateSpeech(text, selectedVoiceObj.value);
      if (pcmData) {
        const newItem = { id: Math.random().toString(36).substr(2, 9), text: text.slice(0, 50) + '...', voice: voiceName, audio: pcmData, timestamp: Date.now() };
        setHistory(prev => {
            const updated = [newItem, ...prev].slice(0, 20);
            localStorage.setItem('master_voice_history_v2', JSON.stringify(updated));
            return updated;
        });
        await playPCM(pcmData);
      }
    } catch (e: any) {
      alert(`Error: ${e.message || "Failed to generate audio."}`);
    } finally {
      setLoading(false);
    }
  };

  const dynamicHowTo = toolConfig?.howToUseMy ? toolConfig.howToUseMy.split('\n').filter(s => s.trim()) : ["၁။ စာသားထည့်ပါ။", "၂။ အသံရွေးပါ။", "၃။ Generate ကိုနှိပ်ပါ။"];
  const dynamicTips = toolConfig?.proTipsMy ? toolConfig.proTipsMy.split('\n').filter(s => s.trim()) : ["! စာသားအရမ်းများပါက အသံထွက်နှေးနိုင်ပါသည်။"];

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-24 px-1 max-w-2xl mx-auto">
      <div className="neon-glass rainbow-neon-frame rounded-[40px] p-8 space-y-6 border border-white/10 shadow-3xl relative overflow-hidden">
        <h2 className="text-xl font-black uppercase tracking-tighter text-cyan-400 text-center">{toolConfig?.nameMy || 'AI'} <span className="text-white">VOICE ARTIST</span></h2>
        
        <div className="space-y-2">
            <label className="text-[9px] font-black text-cyan-200 uppercase tracking-widest block ml-1">ENTER SCRIPT</label>
            <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Type or paste text here..." className="w-full h-40 bg-black/40 border border-white/5 rounded-[32px] p-6 text-sm font-bold text-white resize-none outline-none focus:border-cyan-500/50 shadow-inner" />
        </div>
        
        <div className="space-y-3">
            <h4 className="text-[9px] font-black text-slate-500 uppercase tracking-widest ml-1">SELECT CHARACTER ARTIST</h4>
            <div className="flex gap-2 overflow-x-auto pb-4 scrollbar-hide px-1">
                {voices.map((v) => (
                    <button key={v.name} onClick={() => setVoiceName(v.name)} className={`px-5 py-4 rounded-2xl shrink-0 flex flex-col items-center gap-1 border transition-all group ${voiceName === v.name ? `bg-gradient-to-br ${v.color} border-transparent text-white scale-105 shadow-xl ring-1 ring-white/20` : 'bg-slate-900 border-white/5 text-slate-500 hover:text-slate-300'}`}>
                        <span className="font-black text-[11px] uppercase tracking-tight">{v.name}</span>
                        <span className={`text-[7px] font-bold uppercase ${voiceName === v.name ? 'opacity-90' : 'opacity-40'}`}>{v.gender}</span>
                    </button>
                ))}
            </div>
        </div>

        <button disabled={loading || !text.trim()} onClick={handleGenerate} className="w-full py-5 rounded-[28px] jewel-sapphire jewel-surface text-white font-black text-xs uppercase tracking-[0.4em] shadow-3xl active:scale-95 transition-all">
          {loading ? 'AI IS SYNTHESIZING...' : 'GENERATE HD VOICE'}
        </button>
      </div>

      {history.length > 0 && (
          <div className="space-y-3 pt-2">
              <h4 className="text-[9px] font-black text-white uppercase tracking-widest ml-4 drop-shadow-sm">RECENT VOICES</h4>
              <div className="grid gap-2">
                {history.map(item => (
                    <div key={item.id} onClick={() => playPCM(item.audio)} className="bg-slate-900/60 backdrop-blur-xl p-4 rounded-[20px] flex items-center justify-between border border-white/5 cursor-pointer hover:bg-blue-900/10 hover:border-blue-500/20 transition-all group">
                        <p className="text-[11px] font-bold text-slate-200 truncate flex-1">{item.text}</p>
                        <span className="text-[8px] font-black text-cyan-300 uppercase bg-cyan-900/30 px-3 py-1.5 rounded-lg ml-4 shadow-inner">{item.voice}</span>
                    </div>
                ))}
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

export default VoiceView;
