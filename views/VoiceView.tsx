import React, { useState, useEffect, useRef } from 'react';
import { generateSpeech, playPCM } from '../services/geminiService';

type SubStyle = 'GOLD' | 'BLUE' | 'RUBY' | 'DIAMOND' | 'EMERALD';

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
  const [performance, setPerformance] = useState('PROFESSIONAL');
  const [apiType, setApiType] = useState<'app' | 'own'>('app');
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('master_voice_api_key') || '');
  
  const [showOptions, setShowOptions] = useState(false);
  const [proSubtitles, setProSubtitles] = useState(false);
  const [selectedTier, setSelectedTier] = useState<number | null>(null);

  // History State
  const [history, setHistory] = useState<HistoryItem[]>(() => {
    const saved = localStorage.getItem('master_voice_history_v2');
    return saved ? JSON.parse(saved) : [];
  });

  // Result & Sync States
  const [resultAudio, setResultAudio] = useState<string | null>(null);
  const [resultSubtitles, setResultSubtitles] = useState<string | null>(null);
  const [activeSubStyle, setActiveSubStyle] = useState<SubStyle>('GOLD');
  const [currentDisplaySub, setCurrentDisplaySub] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  
  const playbackTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    localStorage.setItem('master_voice_api_key', apiKey);
  }, [apiKey]);

  useEffect(() => {
    localStorage.setItem('master_voice_history_v2', JSON.stringify(history));
  }, [history]);

  const handleCheckWordCount = () => {
    if (!text.trim()) {
      alert("အသံထုတ်ဖို့အတွက် စာသားအရင်ထည့်ပေးပါ။");
      return;
    }
    setShowOptions(true);
    const len = text.length;
    if (len <= 1500) setSelectedTier(1500);
    else if (len <= 2500) setSelectedTier(2500);
    else if (len <= 3500) setSelectedTier(3500);
    else setSelectedTier(4500);
  };

  const startLiveSubtitles = (fullText: string, duration: number) => {
    if (playbackTimeoutRef.current) clearTimeout(playbackTimeoutRef.current);
    setIsPlaying(true);
    
    const rawChunks = fullText.split(/([။၊\n])/).filter(c => c.trim().length > 0);
    const chunks: string[] = [];
    rawChunks.forEach(chunk => {
      if (chunk.length > 20) {
        const words = chunk.split(' ');
        for (let i = 0; i < words.length; i += 3) {
          const sub = words.slice(i, i + 3).join(' ');
          if (sub) chunks.push(sub);
        }
      } else {
        chunks.push(chunk);
      }
    });

    if (chunks.length === 0) {
      setCurrentDisplaySub(fullText);
      return;
    }

    const totalChars = chunks.join('').length;
    
    const showNext = (idx: number) => {
      if (idx >= chunks.length) {
        setIsPlaying(false);
        return;
      }
      
      setCurrentDisplaySub(chunks[idx]);
      const chunkDelay = (chunks[idx].length / totalChars) * duration * 1000;
      
      playbackTimeoutRef.current = window.setTimeout(() => {
        showNext(idx + 1);
      }, chunkDelay);
    };

    showNext(0);
  };

  const voices = [
    { name: 'PUCK', gender: 'MALE', value: 'Puck', color: 'from-orange-500 to-amber-600' },
    { name: 'KORE', gender: 'FEMALE', value: 'Kore', color: 'from-pink-500 to-rose-600' },
    { name: 'CHARON', gender: 'MALE', value: 'Charon', color: 'from-slate-600 to-slate-800' },
    { name: 'FENRIR', gender: 'MALE', value: 'Fenrir', color: 'from-indigo-500 to-blue-700' },
    { name: 'ZEPHYR', gender: 'FEMALE', value: 'Zephyr', color: 'from-emerald-500 to-teal-700' },
    { name: 'LUCIAN', gender: 'MALE', value: 'Puck', color: 'from-blue-400 to-indigo-600' },
    { name: 'FREYA', gender: 'FEMALE', value: 'Kore', color: 'from-purple-400 to-violet-600' },
    { name: 'ORION', gender: 'MALE', value: 'Fenrir', color: 'from-cyan-500 to-blue-600' },
    { name: 'ELARA', gender: 'FEMALE', value: 'Zephyr', color: 'from-lime-400 to-green-600' },
    { name: 'SILAS', gender: 'MALE', value: 'Charon', color: 'from-stone-500 to-gray-700' },
    { name: 'IRIS', gender: 'FEMALE', value: 'Kore', color: 'from-rose-400 to-red-600' },
    { name: 'LEO', gender: 'MALE', value: 'Puck', color: 'from-amber-400 to-yellow-600' },
    { name: 'MAYA', gender: 'FEMALE', value: 'Zephyr', color: 'from-teal-400 to-cyan-600' },
    { name: 'HUGO', gender: 'MALE', value: 'Fenrir', color: 'from-blue-600 to-slate-700' },
    { name: 'NOVA', gender: 'FEMALE', value: 'Kore', color: 'from-fuchsia-400 to-purple-600' },
    { name: 'AXEL', gender: 'MALE', value: 'Charon', color: 'from-slate-700 to-black' },
    { name: 'LUNA', gender: 'FEMALE', value: 'Zephyr', color: 'from-sky-400 to-indigo-500' },
    { name: 'FELIX', gender: 'MALE', value: 'Puck', color: 'from-orange-400 to-red-500' },
    { name: 'SOPHIE', gender: 'FEMALE', value: 'Kore', color: 'from-pink-300 to-rose-400' },
    { name: 'FINN', gender: 'MALE', value: 'Fenrir', color: 'from-blue-300 to-blue-500' },
  ];

  const handleGenerate = async () => {
    if (!text) return;
    if (apiType === 'own' && !apiKey.trim()) {
      alert("GEMINI API KEY အရင်ထည့်ပေးပါ။");
      return;
    }
    if (playbackTimeoutRef.current) clearTimeout(playbackTimeoutRef.current);
    
    setLoading(true);
    setResultAudio(null);
    setResultSubtitles(null);
    setIsPlaying(false);
    setCurrentDisplaySub('');

    try {
      const selectedVoiceObj = voices.find(v => v.name === voiceName) || voices[0];
      const actualVoiceValue = selectedVoiceObj.value;

      // Fix: generateSpeech now correctly receives performance parameter as the 4th argument
      const pcmData = await generateSpeech(text, actualVoiceValue, apiType === 'own' ? apiKey : undefined, performance);
      if (pcmData) {
        setResultAudio(pcmData);
        
        const newItem: HistoryItem = {
          id: Math.random().toString(36).substr(2, 9),
          text: text.slice(0, 100) + (text.length > 100 ? '...' : ''),
          voice: voiceName,
          audio: pcmData,
          timestamp: Date.now()
        };
        setHistory(prev => [newItem, ...prev].slice(0, 20));

        // Fixed: Destructure source to access buffer property correctly
        const { source } = await playPCM(pcmData);
        const duration = source.buffer?.duration || 0;
        
        if (proSubtitles) {
          const srtMock = `1\n00:00:00,000 --> 00:00:10,000\n${text}`;
          setResultSubtitles(srtMock);
          startLiveSubtitles(text, duration);
        }
      }
    } catch (error) {
      console.error(error);
      alert('Generation failed. Please check your API key or Quota.');
    } finally {
      setLoading(false);
    }
  };

  const deleteHistoryItem = (id: string) => {
    setHistory(prev => prev.filter(item => item.id !== id));
  };

  const clearHistory = () => {
    if (window.confirm("History အားလုံးကို ဖျက်မှာ သေချာပါသလား?")) {
      setHistory([]);
      localStorage.removeItem('master_voice_history_v2');
    }
  };

  const playHistoryItem = async (audio: string, fullText: string) => {
    if (playbackTimeoutRef.current) clearTimeout(playbackTimeoutRef.current);
    // Fixed: Destructure source to access buffer property correctly
    const { source } = await playPCM(audio);
    const duration = source.buffer?.duration || 0;
    
    setResultAudio(audio);
    if (proSubtitles) {
      startLiveSubtitles(fullText, duration);
    } else {
      setCurrentDisplaySub('');
      setIsPlaying(false);
    }
  };

  const tiers = [
    { label: '< 1,500 CHARS', credits: '0 CRD', value: 1500 },
    { label: '< 2,500 CHARS', credits: '0 CRD', value: 2500 },
    { label: '< 3,500 CHARS', credits: '0 CRD', value: 3500 },
    { label: '< 4,500 CHARS', credits: '0 CRD', value: 4500 },
  ];

  const subStyles: { id: SubStyle; name: string; class: string; glow: string; textClass: string }[] = [
    { id: 'GOLD', name: 'GOLD', class: 'bg-amber-400', glow: 'shadow-[0_0_20px_rgba(251,191,36,0.6)] border-amber-500/30', textClass: 'text-amber-400 drop-shadow-[0_0_12px_rgba(251,191,36,1)]' },
    { id: 'BLUE', name: 'BLUE', class: 'bg-cyan-400', glow: 'shadow-[0_0_20px_rgba(34,211,238,0.6)] border-cyan-500/30', textClass: 'text-cyan-400 drop-shadow-[0_0_12px_rgba(34,211,238,1)]' },
    { id: 'RUBY', name: 'RUBY', class: 'bg-rose-400', glow: 'shadow-[0_0_20px_rgba(244,63,94,0.6)] border-rose-500/30', textClass: 'text-rose-400 drop-shadow-[0_0_12px_rgba(244,63,94,1)]' },
    { id: 'EMERALD', name: 'EMERALD', class: 'bg-emerald-400', glow: 'shadow-[0_0_20px_rgba(16,185,129,0.6)] border-emerald-500/30', textClass: 'text-emerald-400 drop-shadow-[0_0_12px_rgba(16,185,129,1)]' },
    { id: 'DIAMOND', name: 'DIAMOND', class: 'bg-white', glow: 'shadow-[0_0_20px_rgba(255,255,255,0.4)] border-white/20', textClass: 'text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.8)]' },
  ];

  const currentStyle = subStyles.find(s => s.id === activeSubStyle)!;

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-24 px-1">
      
      {/* 1. API Switcher */}
      <div className="flex bg-slate-900/60 backdrop-blur-xl p-1 rounded-2xl border border-white/10 shadow-lg">
        <button onClick={() => setApiType('app')} className={`flex-1 py-2 rounded-xl font-black text-[9px] uppercase tracking-widest transition-all flex items-center justify-center gap-1.5 ${apiType === 'app' ? 'jewel-sapphire shadow-[0_0_15px_rgba(37,99,235,0.4)] text-white' : 'text-slate-400 hover:text-white'}`}>
          APP API <span className="text-[8px]">🔒</span>
        </button>
        <button onClick={() => setApiType('own')} className={`flex-1 py-2 rounded-xl font-black text-[9px] uppercase tracking-widest transition-all ${apiType === 'own' ? 'jewel-sapphire shadow-[0_0_15px_rgba(37,99,235,0.4)] text-white' : 'text-slate-400 hover:text-white'}`}>
          OWN API
        </button>
      </div>

      {/* 2. OWN API KEY BOX */}
      {apiType === 'own' && (
        <div className="neon-glass rounded-2xl p-4 border border-amber-500/20 space-y-2 shadow-inner animate-in zoom-in-95 duration-300">
            <h4 className="text-[9px] font-black text-amber-200 uppercase tracking-widest ml-1">GEMINI API KEY</h4>
            <div className="relative">
              <input 
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="Paste Key Here..."
                className="w-full bg-black/40 border border-amber-500/30 rounded-xl p-3 text-xs font-bold text-white focus:ring-1 focus:ring-amber-500 outline-none transition-all placeholder:text-slate-600 shadow-inner"
              />
            </div>
        </div>
      )}

      {/* 3. Script Input */}
      <div className="neon-glass rounded-[24px] p-4 border border-white/10 space-y-2 shadow-2xl relative">
        <div className="flex justify-between items-center px-1">
            <div className="flex items-center gap-2">
              <label className="text-[9px] font-black text-cyan-200 uppercase tracking-widest">SCRIPT TEXT</label>
              <span className="bg-slate-800 border border-white/10 px-2 py-0.5 rounded text-[8px] font-black text-white">{text.length}/4500</span>
            </div>
            <div className="flex gap-2">
                <button onClick={async () => setText(await navigator.clipboard.readText())} className="text-[8px] font-black text-blue-300 uppercase tracking-widest hover:text-white transition-colors bg-blue-500/10 px-2 py-1 rounded border border-blue-500/20">PASTE</button>
                <button onClick={() => { setText(''); setShowOptions(false); setResultAudio(null); }} className="text-[8px] font-black text-rose-300 uppercase tracking-widest hover:text-white transition-colors bg-rose-500/10 px-2 py-1 rounded border border-rose-500/20">CLEAR</button>
            </div>
        </div>
        <textarea
            value={text}
            onChange={(e) => { setText(e.target.value); setShowOptions(false); setResultAudio(null); }}
            placeholder="Enter script content here..."
            className="w-full h-32 bg-black/40 border border-white/5 focus:border-cyan-500/50 rounded-xl p-3 text-xs font-bold leading-relaxed text-white placeholder:text-slate-600 resize-none custom-scrollbar outline-none shadow-inner"
        />
      </div>

      {/* 4. Selection Buttons */}
      <div className="space-y-4">
          <div className="space-y-2">
              <h4 className="text-[9px] font-black text-slate-300 uppercase tracking-widest ml-1">VOICE PERFORMANCE</h4>
              <div className="grid grid-cols-4 gap-1.5">
                  {['EXCITING', 'CALM', 'PROFESSIONAL', 'NARRATIVE'].map((perf) => (
                      <button key={perf} onClick={() => setPerformance(perf)} className={`py-2.5 rounded-xl font-black text-[7px] uppercase tracking-tighter transition-all border ${performance === perf ? 'jewel-emerald border-transparent shadow-[0_0_15px_rgba(16,185,129,0.3)] text-white scale-105' : 'bg-slate-900 border-white/10 text-slate-400 hover:text-white hover:border-white/20'}`}>{perf}</button>
                  ))}
              </div>
          </div>
          
          <div className="space-y-2">
              <h4 className="text-[9px] font-black text-slate-300 uppercase tracking-widest ml-1">SELECT CHARACTER</h4>
              <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide px-1">
                  {voices.map((v, idx) => (
                      <button 
                        key={`${v.name}-${idx}`} 
                        onClick={() => setVoiceName(v.name)} 
                        className={`px-3 py-3 rounded-xl shrink-0 flex flex-col items-center gap-0.5 transition-all border group ${voiceName === v.name ? `bg-gradient-to-br ${v.color} border-transparent shadow-[0_0_20px_rgba(255,255,255,0.2)] scale-105 ring-1 ring-white/20` : 'bg-slate-900 border-white/10 text-slate-400 hover:bg-white/5 hover:border-white/20'}`}
                      >
                          <span className={`font-black text-[10px] tracking-tight ${voiceName === v.name ? 'text-white' : 'text-slate-400'}`}>{v.name}</span>
                          <span className={`text-[6px] font-black uppercase tracking-wider ${voiceName === v.name ? 'opacity-90 text-white' : 'opacity-40'}`}>{v.gender}</span>
                      </button>
                  ))}
              </div>
          </div>
      </div>

      {/* 5. Logic Section */}
      {!showOptions ? (
          <button disabled={!text} onClick={handleCheckWordCount} className="w-full py-4 rounded-2xl jewel-sapphire jewel-surface font-black text-[10px] uppercase tracking-[0.2em] shadow-[0_0_30px_rgba(37,99,235,0.4)] active:scale-95 disabled:opacity-30 disabled:grayscale text-white border border-white/10 transition-all hover:brightness-110">
              CHECK WORD COUNT (MANDATORY)
          </button>
      ) : (
          <div className="space-y-3 animate-in fade-in zoom-in-95 duration-500">
              <div className="bg-slate-900/60 rounded-xl p-3 border border-white/10 flex justify-between items-center shadow-lg">
                  <div className="space-y-0.5">
                      <h4 className="text-[9px] font-black text-white uppercase tracking-widest">GENERATE PRO SUBTITLES</h4>
                      <p className="text-[7px] font-black text-cyan-400 uppercase tracking-widest">SRT FILE (+2 CREDITS)</p>
                  </div>
                  <button onClick={() => setProSubtitles(!proSubtitles)} className={`w-10 h-6 rounded-full p-1 transition-all duration-300 shadow-inner ${proSubtitles ? 'bg-cyan-500' : 'bg-slate-800'}`}>
                      <div className={`w-4 h-4 rounded-full bg-white shadow-md transition-transform duration-300 ${proSubtitles ? 'translate-x-4' : 'translate-x-0'}`}></div>
                  </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                {tiers.map((tier) => (
                    <button
                        key={tier.value}
                        className={`p-3 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-all border ${selectedTier === tier.value ? 'bg-blue-600/20 border-blue-400 shadow-[0_0_15px_rgba(59,130,246,0.3)]' : 'bg-slate-900 border-white/5 opacity-40'}`}
                    >
                        <span className={`text-[7px] font-black uppercase tracking-widest ${selectedTier === tier.value ? 'text-blue-200' : 'text-slate-500'}`}>{tier.label}</span>
                        <span className={`text-[9px] font-black uppercase tracking-tighter ${selectedTier === tier.value ? 'text-white' : 'text-slate-400'}`}>{tier.credits}</span>
                    </button>
                ))}
              </div>

              <button disabled={loading} onClick={handleGenerate} className="w-full py-4 rounded-2xl bg-white text-slate-900 font-black text-[10px] uppercase tracking-[0.2em] shadow-[0_0_40px_rgba(255,255,255,0.4)] active:scale-95 transition-all hover:bg-slate-100">
                  {loading ? 'PROCESSING...' : (proSubtitles ? 'GENERATE AUDIO + SUBS' : 'GENERATE AUDIO ONLY')}
              </button>
          </div>
      )}

      {/* 6. Live Subtitle Preview */}
      {resultAudio && proSubtitles && (
        <div className="animate-in fade-in zoom-in-95 duration-700 space-y-2">
            <div className={`bg-black/90 rounded-[28px] p-6 border-2 transition-all duration-700 relative overflow-hidden flex flex-col items-center justify-center text-center min-h-[140px] ${currentStyle.glow}`}>
                <div className="absolute top-4 right-5 flex gap-1">
                    {subStyles.map(s => (
                        <button key={s.id} onClick={() => setActiveSubStyle(s.id)} className={`w-3 h-3 rounded-full border border-white/20 transition-transform ${activeSubStyle === s.id ? 'scale-125 border-white ring-2 ring-white/20' : 'opacity-30 hover:opacity-100'} ${s.class}`} />
                    ))}
                </div>
                <div className="absolute top-4 left-5 flex items-center gap-2">
                    <div className={`w-1.5 h-1.5 rounded-full ${isPlaying ? 'bg-rose-500 animate-pulse shadow-[0_0_10px_#f43f5e]' : 'bg-slate-700'}`}></div>
                    <span className="text-[7px] font-black text-slate-400 uppercase tracking-widest">{isPlaying ? 'LIVE SUBTITLE' : 'PREVIEW'}</span>
                </div>
                <div className="max-w-[95%] px-1 animate-in fade-in duration-300" key={currentDisplaySub}>
                    <p className={`text-md md:text-lg font-black leading-snug tracking-tight ${currentStyle.textClass}`}>
                        {currentDisplaySub || "PREVIEWING..."}
                    </p>
                </div>
            </div>
        </div>
      )}

      {/* Download Buttons Section */}
      {resultAudio && (
        <div className="grid grid-cols-2 gap-2 animate-in fade-in duration-300">
            <button 
              className="py-3.5 rounded-xl bg-slate-900 border border-white/10 text-[8px] font-black text-white uppercase tracking-widest flex items-center justify-center gap-2 active:scale-95 hover:bg-white/5 transition-all shadow-lg"
              onClick={() => {
                const blob = new Blob([atob(resultAudio)], { type: 'audio/pcm' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a'); a.href = url; a.download = `voice.pcm`; a.click();
              }}
            >
                DOWNLOAD AUDIO
            </button>
            {resultSubtitles && proSubtitles && (
                <button 
                    className="py-3.5 rounded-xl jewel-emerald text-white text-[8px] font-black uppercase tracking-widest shadow-[0_0_20px_rgba(16,185,129,0.3)] active:scale-95 transition-all border border-white/10"
                    onClick={() => {
                        const blob = new Blob([resultSubtitles], { type: 'text/plain' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a'); a.href = url; a.download = `subtitles.srt`; a.click();
                    }}
                >
                    DOWNLOAD .SRT
                </button>
            )}
        </div>
      )}

      {/* 7. History Section */}
      <div className="space-y-3 pt-4">
          <div className="flex justify-between items-center px-1">
              <h4 className="text-[9px] font-black text-white uppercase tracking-widest drop-shadow-sm">VOICE HISTORY</h4>
              {history.length > 0 && (
                  <button onClick={clearHistory} className="text-[7px] font-black text-rose-300 uppercase tracking-widest border border-rose-500/30 px-2 py-1 rounded-lg hover:bg-rose-500/10 transition-colors">CLEAR ALL</button>
              )}
          </div>
          
          {history.length === 0 ? (
              <div className="bg-slate-900/40 border border-white/5 rounded-2xl p-6 text-center">
                  <p className="text-slate-500 text-[9px] font-bold uppercase tracking-wide">NO HISTORY FOUND</p>
              </div>
          ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto custom-scrollbar pr-1">
                  {history.map(item => (
                      <div key={item.id} className="bg-gradient-to-r from-slate-900 to-blue-950 border border-white/5 p-3 rounded-2xl flex items-center justify-between group animate-in slide-in-from-right-2 duration-300 hover:border-white/20 hover:shadow-lg transition-all">
                          <div className="flex-1 min-w-0 pr-3 cursor-pointer" onClick={() => playHistoryItem(item.audio, item.text)}>
                              <p className="text-[10px] font-bold text-white truncate">{item.text}</p>
                              <div className="flex gap-2 mt-1">
                                  <span className="text-[7px] font-black text-cyan-300 uppercase tracking-widest bg-cyan-900/30 px-1.5 py-0.5 rounded-md">{item.voice}</span>
                                  <span className="text-[7px] font-black text-slate-500 pt-0.5">{new Date(item.timestamp).toLocaleTimeString()}</span>
                              </div>
                          </div>
                          <div className="flex gap-2">
                              <button onClick={() => playHistoryItem(item.audio, item.text)} className="w-8 h-8 flex items-center justify-center bg-blue-500/10 rounded-lg text-blue-400 hover:bg-blue-500 hover:text-white transition-all border border-blue-500/20">
                                  <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="m7 4 12 8-12 8V4z"/></svg>
                              </button>
                              <button onClick={() => deleteHistoryItem(item.id)} className="w-8 h-8 flex items-center justify-center bg-rose-500/10 rounded-lg text-rose-400 hover:bg-rose-500 hover:text-white transition-all border border-blue-500/20">
                                  <svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
                              </button>
                          </div>
                      </div>
                  ))}
              </div>
          )}
      </div>
    </div>
  );
};

export default VoiceView;