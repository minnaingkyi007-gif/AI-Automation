
import React, { useState, useEffect } from 'react';
import { ViewType, ToolConfig } from '../types';
import { TOOLS, ICONS } from '../constants';
import { db } from '../services/supabaseService';

interface HomeViewProps {
  onNavigate: (view: ViewType) => void;
}

const HomeView: React.FC<HomeViewProps> = ({ onNavigate }) => {
  const [showNotice, setShowNotice] = useState(true);
  const [toolConfigs, setToolConfigs] = useState<ToolConfig[]>([]);

  useEffect(() => {
    const loadConfigs = async () => {
      const configs = await db.getToolConfigs();
      setToolConfigs(configs || []);
    };
    loadConfigs();
  }, []);

  const getToolRoute = (id: string): ViewType => {
    switch (id) {
      case 'story': return ViewType.STORY;
      case 'thumbnail': return ViewType.THUMBNAIL;
      case 'translate': return ViewType.TRANSLATE;
      case 'aivoice': return ViewType.AI_VOICE;
      case 'subgen': return ViewType.SUB_GEN;
      case 'srt_sub': return ViewType.SRT_SUB;
      case 'novel_trans': return ViewType.NOVEL_TRANS;
      case 'transcribe': return ViewType.TRANSCRIPTION;
      case 'creator': return ViewType.CREATOR;
      case 'downloader': return ViewType.DOWNLOADER;
      case 'video_recap': return ViewType.VIDEO_RECAP;
      default: return ViewType.HOME;
    }
  };

  const getGlowClass = (jewelClass: string) => {
    if (jewelClass.includes('cyan')) return 'glow-cyan';
    if (jewelClass.includes('gold')) return 'glow-gold';
    if (jewelClass.includes('sapphire')) return 'glow-sapphire';
    if (jewelClass.includes('amethyst')) return 'glow-amethyst';
    if (jewelClass.includes('ruby')) return 'glow-ruby';
    if (jewelClass.includes('diamond')) return 'glow-diamond';
    return '';
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-20">
      {showNotice && (
        <div className="relative overflow-hidden rounded-3xl p-4 neon-glass flex flex-col items-center text-center gap-2 border border-white/10">
          <p className="text-[10px] font-bold text-blue-100 uppercase tracking-widest leading-relaxed">Authorized User ID စနစ်ဖြင့် Tool အားလုံးကို အသုံးပြုနိုင်ပါပြီ။</p>
          <button onClick={() => setShowNotice(false)} className="text-[9px] font-black text-cyan-300 uppercase tracking-[0.3em] hover:text-white transition-colors border-b border-cyan-500/30">DISMISS</button>
        </div>
      )}

      <div className="flex justify-between items-end px-3">
        <div className="space-y-0.5">
          <h1 className="text-4xl font-black text-white tracking-tighter drop-shadow-[0_0_20px_rgba(56,189,248,0.3)]">Media <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-500">Master.</span></h1>
          <p className="text-[9px] font-black text-slate-500 uppercase tracking-[0.5em] pl-1">PREMIUM WORKFLOW V9.0</p>
        </div>
        <div className="w-12 h-12 rounded-2xl bg-slate-900 border border-white/10 flex items-center justify-center shadow-2xl relative overflow-hidden group">
            <div className="absolute inset-0 bg-blue-600/20 opacity-0 group-hover:opacity-100 transition-opacity"></div>
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" className="text-cyan-400 relative z-10"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
        </div>
      </div>

      {/* COMPACT KEYBOARD GRID */}
      <div className="grid grid-cols-2 gap-x-5 gap-y-10 px-2 pt-4">
        {TOOLS.map((tool) => {
          const config = toolConfigs.find(c => c.id === tool.id);
          const toolName = config?.nameMy || tool.nameMy;
          const toolDesc = config?.descriptionMy || tool.descriptionMy;

          return (
            <button
              key={tool.id}
              onClick={() => onNavigate(getToolRoute(tool.id))}
              className={`group relative p-4 text-left flex flex-col gap-4 transition-all neon-keycap ${getGlowClass(tool.jewelClass)}`}
            >
              {/* Top Jewel / Glass Icon */}
              <div className={`w-12 h-12 rounded-2xl ${tool.jewelClass} jewel-surface flex items-center justify-center shadow-2xl group-hover:scale-110 transition-transform duration-300 relative z-10 border border-white/20`}>
                {React.cloneElement(ICONS[tool.icon] as React.ReactElement<any>, { width: 22, height: 22, className: 'drop-shadow-lg' })}
              </div>
              
              <div className="space-y-1 relative z-10 mt-auto">
                <div className="text-[7px] font-black text-cyan-400/80 uppercase tracking-[0.25em] mb-1">PRO TOOL</div>
                <h3 className="text-[12px] font-black text-white uppercase tracking-tight leading-tight group-hover:text-cyan-200 transition-colors drop-shadow-md">{toolName}</h3>
                <p className="text-[9px] text-slate-400 font-bold leading-relaxed line-clamp-2 opacity-80 group-hover:opacity-100">{toolDesc}</p>
              </div>
            </button>
          );
        })}
      </div>

      <div className="pt-10 text-center opacity-40">
          <p className="text-[9px] font-black text-slate-600 uppercase tracking-[1em]">END OF TOOLS</p>
      </div>
    </div>
  );
};

export default HomeView;
