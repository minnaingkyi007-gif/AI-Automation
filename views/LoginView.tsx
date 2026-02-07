
import React, { useState, useEffect } from 'react';
import { User } from '../types';
import { db } from '../services/supabaseService';

interface LoginViewProps {
  onLogin: (user: User) => void;
  onAdminSetup: (admin: User) => void;
}

const MASTER_ACTIVATION_KEY = "TM-ADMIN-2026-MASTER"; 

const LoginView: React.FC<LoginViewProps> = ({ onLogin, onAdminSetup }) => {
  const [mode, setMode] = useState<'LOGIN' | 'KEY_VERIFY' | 'ADMIN_SETUP'>('LOGIN');
  const [userId, setUserId] = useState('');
  const [passwordInput, setPasswordInput] = useState('');
  const [masterKeyInput, setMasterKeyInput] = useState('');
  const [setupData, setSetupData] = useState({ id: '', name: '', password: '', ph: '' });
  const [loading, setLoading] = useState(false);
  const [adminExists, setAdminExists] = useState(false);

  useEffect(() => {
    const checkAdmin = async () => {
      const admin = await db.getAdminSettings();
      if (admin) setAdminExists(true);
    };
    checkAdmin();
  }, []);

  const handleLogin = async () => {
    if (!userId.trim() || !passwordInput.trim()) {
      alert("ID နှင့် Password ရိုက်ထည့်ပေးပါ။");
      return;
    }
    setLoading(true);
    try {
      const user = await db.getUserById(userId);
      if (user) {
        if (user.password === passwordInput) {
          if (user.isBlocked) {
            alert("⚠️ သင်၏အသုံးပြုခွင့်ကို ပိတ်ပင်ထားပါသည်။");
          } else {
            onLogin(user);
          }
        } else {
          alert("❌ Secret Code/Password မှားယွင်းနေပါသည်။");
        }
      } else {
        alert("❌ ရှာမတွေ့ပါ။ Admin က ထုတ်ပေးထားသော ID ဖြစ်ရပါမည်။");
      }
    } catch (err) {
      alert("Database Connection Error!");
    } finally {
      setLoading(false);
    }
  };

  const completeAdminSetup = async () => {
    if(!setupData.id || !setupData.password) {
      alert("Admin ID နှင့် Password ဖြည့်ပေးပါ။");
      return;
    }
    const admin: User = {
      id: setupData.id,
      name: setupData.name || 'Master Admin',
      role: 'ADMIN',
      credits: 999999,
      dailyUsage: {},
      lastLogin: Date.now(),
      devices: [navigator.userAgent],
      isBlocked: false,
      joinedAt: Date.now(),
      password: setupData.password,
      ph: setupData.ph
    };
    try {
      setLoading(true);
      await db.upsertUser(admin);
      onAdminSetup(admin);
      alert("✅ Admin Setup အောင်မြင်ပါသည်။");
    } catch (err) { alert("Setup Error!"); } finally { setLoading(false); }
  };

  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center p-4 animate-in fade-in duration-500">
      <div className="neon-glass rounded-[48px] p-12 w-full max-w-sm space-y-10 shadow-3xl border border-white/10 relative overflow-hidden">
        
        <div className="text-center space-y-2 relative z-10">
          <h2 className="text-3xl font-black text-white tracking-tighter uppercase drop-shadow-md">
            {mode === 'LOGIN' ? 'LOGIN GATEWAY' : 'CORE SETUP'}
          </h2>
          <div className="flex items-center justify-center gap-2">
            <span className={`w-2 h-2 ${adminExists ? 'bg-emerald-500 shadow-[0_0_8px_#10b981]' : 'bg-rose-500 animate-pulse'} rounded-full`}></span>
            <p className="text-[10px] font-black text-blue-300 uppercase tracking-widest">
              {adminExists ? 'CLOUD CONNECTED' : 'UNINITIALIZED'}
            </p>
          </div>
        </div>

        <div className="space-y-6 relative z-10">
          {mode === 'LOGIN' && (
            <>
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-[9px] font-black text-cyan-200 uppercase tracking-widest ml-1 drop-shadow-sm">USER ID / ADMIN ID</label>
                  <input type="text" value={userId} onChange={(e) => setUserId(e.target.value)} placeholder="Enter Your ID..." className="w-full bg-black/40 border border-white/10 rounded-2xl p-5 text-sm font-black text-white focus:ring-1 focus:ring-cyan-500 outline-none placeholder:text-slate-600 shadow-inner transition-all" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[9px] font-black text-cyan-200 uppercase tracking-widest ml-1 drop-shadow-sm">PASSWORD (SECRET CODE)</label>
                  <input type="password" value={passwordInput} onChange={(e) => setPasswordInput(e.target.value)} placeholder="••••••••" className="w-full bg-black/40 border border-white/10 rounded-2xl p-5 text-sm font-black text-white focus:ring-1 focus:ring-cyan-500 outline-none placeholder:text-slate-600 shadow-inner transition-all" />
                </div>
              </div>
              <button onClick={handleLogin} disabled={loading} className="w-full py-5 rounded-[24px] jewel-sapphire jewel-surface font-black text-xs uppercase tracking-widest shadow-[0_0_30px_rgba(37,99,235,0.4)] active:scale-95 transition-all text-white border border-white/10">
                {loading ? 'SYNCING...' : 'SIGN IN NOW'}
              </button>
              
              <div className="pt-4 text-center">
                <button onClick={() => setMode('KEY_VERIFY')} className="text-[9px] font-black text-slate-500 uppercase tracking-widest hover:text-cyan-300 transition-colors">
                  {adminExists ? "ADMIN EMERGENCY ACCESS" : "INITIALIZE MASTER SETUP"}
                </button>
              </div>
            </>
          )}

          {mode === 'KEY_VERIFY' && (
            <div className="space-y-6">
               <div className="space-y-2 text-center">
                 <p className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">ENTER MASTER ACTIVATION KEY</p>
                 <input type="password" value={masterKeyInput} onChange={(e) => setMasterKeyInput(e.target.value)} placeholder="••••••••••••" className="w-full bg-black/40 border border-white/10 rounded-2xl p-5 text-sm font-black text-white text-center outline-none focus:ring-1 focus:ring-rose-500 placeholder:text-slate-600 shadow-inner" />
               </div>
               <button onClick={() => masterKeyInput === MASTER_ACTIVATION_KEY ? setMode('ADMIN_SETUP') : alert("INVALID KEY")} className="w-full py-5 rounded-[24px] jewel-ruby jewel-surface font-black text-xs uppercase tracking-widest text-white shadow-lg border border-white/10">VERIFY KEY</button>
               <button onClick={() => setMode('LOGIN')} className="w-full text-[9px] font-black text-slate-500 uppercase text-center hover:text-white transition-colors">BACK</button>
            </div>
          )}

          {mode === 'ADMIN_SETUP' && (
            <div className="space-y-4">
               <div className="text-center mb-2">
                 <p className="text-[9px] font-black text-rose-500 uppercase tracking-widest">MASTER OVERWRITE MODE ACTIVE</p>
               </div>
               <input type="text" placeholder="NEW ADMIN ID" value={setupData.id} onChange={e => setSetupData({...setupData, id: e.target.value})} className="w-full bg-black/40 border border-white/10 rounded-2xl p-4 text-[11px] font-bold text-white outline-none placeholder:text-slate-500 focus:border-cyan-500/50" />
               <input type="password" placeholder="NEW ADMIN PASSWORD" value={setupData.password} onChange={e => setSetupData({...setupData, password: e.target.value})} className="w-full bg-black/40 border border-white/10 rounded-2xl p-4 text-[11px] font-bold text-white outline-none placeholder:text-slate-500 focus:border-cyan-500/50" />
               <input type="text" placeholder="ADMIN DISPLAY NAME" value={setupData.name} onChange={e => setSetupData({...setupData, name: e.target.value})} className="w-full bg-black/40 border border-white/10 rounded-2xl p-4 text-[11px] font-bold text-white outline-none placeholder:text-slate-500 focus:border-cyan-500/50" />
               <button onClick={completeAdminSetup} disabled={loading} className="w-full py-5 rounded-2xl jewel-sapphire jewel-surface font-black text-[10px] uppercase text-white shadow-lg border border-white/10">
                 {loading ? 'INITIALIZING...' : 'FINISH ADMIN SETUP'}
               </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default LoginView;
