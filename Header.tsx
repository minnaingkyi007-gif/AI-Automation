import React from 'react';
import { ViewType, User } from './types';

interface HeaderProps {
  currentView: ViewType;
  onNavigate: (view: ViewType) => void;
  user: User | null;
  onLogout: () => void;
}

const Header: React.FC<HeaderProps> = ({ currentView, onNavigate, user, onLogout }) => {
  return (
    <header className="h-full border-b border-white/10 px-6 flex items-center justify-between backdrop-blur-3xl bg-[#010409]/90 pointer-events-auto shadow-[0_4px_30px_rgba(0,0,0,0.5)]">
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
  );
};

export default Header;