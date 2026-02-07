import React, { useState, useEffect } from 'react';
import { ViewType, ToolConfig } from './types';
import { TOOLS, ICONS } from './constants';
import { db } from './supabaseService';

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

  const getSurfaceClass = (jewelClass: string) => {
    if (jewelClass.includes('gold')) return 'jewel-surface-gold';
    if (jewelClass.includes('diamond')) return 'jewel-surface-diamond';
    if (jewelClass.includes('ruby')) return 'jewel-surface-ruby';
    if (jewelClass.includes('cyan')) return 'jewel-surface-cyan';
    if (jewelClass.includes('amethyst')) return 'jewel-surface-amethyst';
    if (jewelClass.includes('sapphire')) return 'jewel-surface-sapphire';
    if (jewelClass.includes('emerald')) return 'jewel-surface-emerald';
    if (jewelClass.includes('amber')) return 'jewel-surface-amber';
    return '';
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700 pb-24 px-1">
      {showNotice && (
        <div className="relative overflow-hidden rounded-[24px] p-5 neon-glass flex flex-col items-center text-center gap-2 border border-white/10 mx-2 shadow-2xl">
          <p className="text-[10px] font-black text-white uppercase tracking-widest leading-relaxed">Authorized User ID စနစ်ဖြင့် Tool အားလုံးကို အသုံးပြုနိုင်ပါပြီ။</p>
          <button onClick={() => setShowNotice(false)} className="text-[9px] font-black text-cyan-400 uppercase tracking-[0.4em] hover:text-white transition-all border-b border-cyan-500/30">DISMISS</button>
        </div>
      )}

      <div className="flex justify-between items-end px-4 pt-2">
        <div className="space-y-0.5">
          <h1 className="text-3xl font-black text-white tracking-tighter drop-shadow-[0_0_20px_rgba(56,189,248,0.3)] uppercase">Master <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-blue-400 to-purple-500">AI.</span></h1>
          <p className="text-[8px] font-black text-slate-500 uppercase tracking-[0.6em] pl-1">PREMIUM ELITE V9.0</p>
        </div>
        <div className="w-12 h-12 rounded-2xl bg-slate-950 border-2 border-white/10 flex items-center justify-center shadow-2xl active:scale-90 transition-transform">
            <svg xmlns="http://www.w3.org/2000/svg" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" className="text-cyan-400"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
        </div>
      </div>

      {/* UNIQUE DUAL-TONE GRADIENT GRID */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 px-3 pt-2">
        {TOOLS.map((tool) => {
          const config = toolConfigs.find(c => c.id === tool.id);
          const toolName = config?.nameMy || tool.nameMy;
          const toolDesc = config?.descriptionMy || tool.descriptionMy;

          return (
            <button
              key={tool.id}
              onClick={() => onNavigate(getToolRoute(tool.id))}
              className={`group transition-all neon-keycap ${getSurfaceClass(tool.jewelClass)}`}
            >
              {/* Glass Icon Holder */}
              <div className="w-10 h-10 rounded-[16px] bg-white/25 backdrop-blur-md flex items-center justify-center border border-white/30 shadow-inner group-hover:scale-110 transition-transform duration-300 relative z-10 mb-3">
                {React.cloneElement(ICONS[tool.icon] as React.ReactElement<any>, { 
                  width: 20, 
                  height: 20, 
                  className: 'text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]' 
                })}
              </div>
              
              <div className="space-y-0.5 relative z-10 w-full text-center px-1">
                <h3 className="text-[10px] font-black text-white uppercase tracking-tight leading-tight drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)]">
                  {toolName}
                </h3>
                <p className="text-[7px] font-bold text-white/80 leading-tight line-clamp-1 opacity-90">
                  {toolDesc}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      <div className="pt-16 text-center opacity-40">
          <p className="text-[9px] font-black text-slate-700 uppercase tracking-[1.5em]">ULTRA AI SYSTEM</p>
      </div>
    </div>
  );
};

export default HomeView;