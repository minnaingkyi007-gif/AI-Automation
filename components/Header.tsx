
import React, { useState } from 'react';
import { ViewType, User } from '../types';

interface HeaderProps {
  currentView: ViewType;
  onNavigate: (view: ViewType) => void;
  user: User | null;
  onLogout: () => void;
}

const Header: React.FC<HeaderProps> = ({ currentView, onNavigate, user, onLogout }) => {
  const [showConfig, setShowConfig] = useState(false);
  const [sessionKey, setSessionKey] = useState(() => localStorage.getItem('tm_global_api_key') || '');

  const saveKey = () => {
    localStorage.setItem('tm_global_api_key', sessionKey.trim());
    setShowConfig(false);
    // Reload to ensure all services purge old instances and use the new key
    window.location.reload(); 
  };

  const hasGlobalKey = !!localStorage.getItem('tm_global_api_key');

  return (
    <>
      <header className="h-full border-b border-white/10 px-6 flex items-center justify-between backdrop-blur-3xl bg-[#010409]/90 pointer-events-auto shadow-[0_4px_30px_rgba(0,0,0,0.5)] relative z-[4000]">
        <div className="flex items-center gap-4">
          {currentView !== ViewType.HOME && currentView !== ViewType.LOGIN && (
            <button onClick={() => onNavigate(ViewType.HOME)} className="w-9 h-9 flex items-center justify-center bg-white/5 rounded-xl border border-white/10 active:scale-90 transition-all pointer-events-auto text-white hover:bg-white/10 hover:shadow-[0_0_15px_rgba(255,255,255,0.2)]">
              <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="m15 18-6-6 6-6"/></svg>
            </button>
          )}
          <h1 className="text-sm font-black tracking-tighter text-white uppercase drop-shadow-[0_0_15px_rgba(56,189,248,0.5)] flex items-center gap-2">
            <span className="text-cyan-400">MASTER</span> <span className="text-slate-200">AI</span>
          </h1>
        </div>
        
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setShowConfig(true)}
            className={`w-9 h-9 flex items-center justify-center rounded-xl border transition-all active:scale-90 pointer-events-auto cursor-pointer ${hasGlobalKey ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.2)]' : 'bg-white/5 border-white/10 text-slate-400 animate-pulse'}`}
            title="Global API Settings"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"/><circle cx="12" cy="12" r="3"/></svg>
          </button>

          {user ? (
            <div className="flex items-center gap-3 pointer-events-auto bg-white/5 py-1.5 px-3 rounded-2xl border border-white/5">
              <div className="text-right hidden sm:block">
                <p className="text-[9px] font-black text-cyan-300 uppercase tracking-widest drop-shadow-md">{user.name}</p>
                <p className="text-[8px] font-bold text-amber-300 uppercase tracking-wide">{user.credits} CRD</p>
              </div>
              <button onClick={onLogout} className="text-[8px] font-black text-rose-100 uppercase bg-rose-600/80 px-4 py-2 rounded-xl active:scale-90 pointer-events-auto hover:bg-rose-500 transition-all shadow-[0_0_15px_rgba(225,29,72,0.4)] tracking-wider">LOGOUT</button>
            </div>
          ) : (
            <button onClick={() => onNavigate(ViewType.LOGIN)} className="text-[9px] font-black text-white uppercase bg-gradient-to-r from-cyan-500 to-blue-600 px-5 py-2.5 rounded-xl active:scale-90 tracking-widest pointer-events-auto hover:shadow-[0_0_20px_rgba(6,182,212,0.5)] transition-all">SIGN IN</button>
          )}
        </div>
      </header>

      {showConfig && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-6 bg-black/90 backdrop-blur-xl animate-in fade-in duration-300 pointer-events-auto">
          <div className="neon-glass rounded-[40px] w-full max-w-sm p-8 space-y-6 border border-white/10 shadow-3xl overflow-hidden relative">
            <div className="absolute -top-10 -right-10 w-32 h-32 bg-blue-500/20 blur-3xl rounded-full"></div>
            <div className="text-center space-y-1">
              <h3 className="text-xl font-black text-white uppercase tracking-tighter">Global Settings</h3>
              <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">Setup your session keys</p>
            </div>

            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-[9px] font-black text-cyan-400 uppercase tracking-widest ml-1">GEMINI API KEY</label>
                <input 
                  type="password" 
                  value={sessionKey} 
                  onChange={(e) => setSessionKey(e.target.value)}
                  placeholder="Paste AI Studio Key here..."
                  className="w-full bg-black/40 border border-white/10 rounded-2xl p-4 text-xs font-bold text-white outline-none focus:ring-1 focus:ring-cyan-500 shadow-inner placeholder:text-slate-600"
                />
                <div className="bg-amber-500/10 border border-amber-500/20 p-2 rounded-xl">
                    <p className="text-[8px] text-amber-200 leading-relaxed px-1">
                    * Vercel တွင် 429 Error တက်နေလျှင် ဤနေရာတွင် Key ထည့်ပါ။
                    </p>
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <button onClick={() => setShowConfig(false)} className="flex-1 py-3 rounded-2xl bg-white/5 text-slate-400 font-black text-[10px] uppercase hover:bg-white/10 transition-colors">CLOSE</button>
              <button onClick={saveKey} className="flex-1 py-3 rounded-2xl jewel-sapphire jewel-surface text-white font-black text-[10px] uppercase shadow-lg hover:brightness-110">SAVE & RELOAD</button>
            </div>

            <div className="pt-4 border-t border-white/5 text-center">
              <a href="https://aistudio.google.com/app/apikey" target="_blank" className="text-[8px] font-black text-blue-400 uppercase tracking-widest hover:underline flex items-center justify-center gap-1">
                GET API KEY FROM GOOGLE AI STUDIO <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6M15 3h6v6M10 14 21 3"/></svg>
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Header;
