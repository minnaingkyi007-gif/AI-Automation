
import React, { useState, useEffect } from 'react';
import { User, ActivityLog } from '../types';
import { db } from '../services/supabaseService';

const AdminDashboardView: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [search, setSearch] = useState('');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newUser, setKeyData] = useState({ id: '', name: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({ totalUsers: 0, activeToday: 0, totalCredits: 0 });

  const SETTINGS_KEY = 'id_report_v8_final_settings';

  const loadData = async () => {
    setLoading(true);
    try {
      const u = await db.getUsers();
      const l = await db.getLogs();
      setUsers(u || []);
      setLogs(l || []);
      
      const totalCrd = (u || []).reduce((acc, curr) => acc + (curr.credits || 0), 0);
      const active = (l || []).filter(log => log.timestamp > Date.now() - 24 * 60 * 60 * 1000).length;
      setStats({ totalUsers: (u || []).length, activeToday: active, totalCredits: totalCrd });
    } catch (e) {
      console.error("Load error", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  // --- HELPER: SYNCHRONOUS SAVE ---
  const forceLocalSave = (updatedUsers: User[]) => {
    try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify({ users: updatedUsers }));
    } catch (e) {
        console.error("Critical Local Save Error", e);
    }
  };

  // --- BACKUP & RESTORE TOOLS ---
  const handleExportBackup = () => {
    const backupData = {
        timestamp: Date.now(),
        exportedBy: "Transcript Master Admin",
        users: users,
        logs: logs,
        version: "Jewel Edition 9.0"
    };
    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `TM_FULL_BACKUP_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportRestore = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
        try {
            const rawData = JSON.parse(event.target?.result as string);
            if (!rawData.users || !Array.isArray(rawData.users)) {
                throw new Error("Invalid backup file format.");
            }

            const confirmRestore = window.confirm(`⚠️ Restore လုပ်မှာ သေချာလား? ဤလုပ်ဆောင်ချက်သည် လက်ရှိ Database ထဲရှိ အသုံးပြုသူ ${rawData.users.length} ဦးကို Update လုပ်ပါမည်။ (Existing IDs will be overwritten)`);
            
            if (confirmRestore) {
                setLoading(true);
                // Synchronous Local Update First
                forceLocalSave(rawData.users);
                setUsers(rawData.users);

                // Then Async Cloud Sync
                for (const user of rawData.users) {
                    await db.upsertUser(user);
                }
                if (rawData.logs && Array.isArray(rawData.logs)) {
                   for (const log of rawData.logs) {
                       await db.addLog(log);
                   }
                }
                alert("✅ Restore အောင်မြင်ပါသည်။");
                await loadData();
            }
        } catch (err: any) {
            alert("❌ Error: Restore လုပ်၍မရပါ။ " + err.message);
        } finally {
            setLoading(false);
        }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleAddUser = async () => {
    if (!newUser.id || !newUser.password) {
      alert("ID နှင့် Password ဖြည့်ပေးပါ။");
      return;
    }
    
    const createdUser: User = {
      id: newUser.id.trim(),
      name: newUser.name.trim() || 'User',
      role: 'USER',
      credits: 10,
      dailyUsage: {},
      lastLogin: 0,
      devices: [],
      isBlocked: false,
      joinedAt: Date.now(),
      password: newUser.password.trim()
    };
    
    // 1. UPDATE STATE IMMEDIATELY
    const updatedUsers = [createdUser, ...users];
    setUsers(updatedUsers);
    
    // 2. STRICT SYNCHRONOUS LOCAL SAVE (CRITICAL)
    forceLocalSave(updatedUsers);

    // 3. Update Stats
    const totalCrd = updatedUsers.reduce((acc, curr) => acc + (curr.credits || 0), 0);
    setStats(prev => ({ ...prev, totalUsers: updatedUsers.length, totalCredits: totalCrd }));
    
    setShowAddModal(false);
    setKeyData({ id: '', name: '', password: '' });
    
    // 4. Background Cloud Sync
    db.upsertUser(createdUser).catch(console.error);
  };

  const toggleBlock = async (userId: string) => {
    const user = users.find(u => u.id === userId);
    if (!user) return;
    
    const updatedUser = { ...user, isBlocked: !user.isBlocked };
    const updatedList = users.map(u => u.id === userId ? updatedUser : u);
    
    // 1. UPDATE STATE
    setUsers(updatedList);
    
    // 2. STRICT SYNCHRONOUS LOCAL SAVE
    forceLocalSave(updatedList);

    // 3. Background Cloud Sync
    db.upsertUser(updatedUser).catch(console.error);
  };

  const handleDeleteUser = async (userId: string) => {
    if (!userId) return;
    
    // Ensure Confirm doesn't block logic flow improperly (Standard blocking behavior is expected, but execution after must be instant)
    if (window.confirm(`⚠️ ဖျက်မှာ သေချာလား? ID: ${userId}`)) {
        const updatedUsers = users.filter(u => u.id !== userId);
        
        // 1. UPDATE STATE
        setUsers(updatedUsers);
        
        // 2. STRICT SYNCHRONOUS LOCAL SAVE
        forceLocalSave(updatedUsers);
        
        // 3. Update Stats
        const totalCrd = updatedUsers.reduce((acc, curr) => acc + (curr.credits || 0), 0);
        setStats(prev => ({ 
            ...prev, 
            totalUsers: updatedUsers.length, 
            totalCredits: totalCrd 
        }));
        
        // 4. Background Cloud Sync
        db.deleteUser(userId).catch(err => {
            console.error("Deletion failed in background:", err);
        });
    }
  };

  const addCredits = async (userId: string, amount: number) => {
    const user = users.find(u => u.id === userId);
    if (user) {
      const updated = { ...user, credits: (user.credits || 0) + amount };
      const updatedUsers = users.map(u => u.id === userId ? updated : u);
      
      setUsers(updatedUsers);
      forceLocalSave(updatedUsers); // Sync Save

      const totalCrd = updatedUsers.reduce((acc, curr) => acc + (curr.credits || 0), 0);
      setStats(prev => ({ ...prev, totalCredits: totalCrd }));
      
      db.upsertUser(updated).catch(console.error);
    }
  };

  const filteredUsers = (users || []).filter(u => {
    if (!u || !u.id) return false;
    const s = (search || "").toLowerCase();
    return u.id.toLowerCase().includes(s) || (u.name || "").toLowerCase().includes(s);
  });

  return (
    <div className="space-y-6 pb-40 animate-in fade-in duration-500 max-w-3xl mx-auto px-1">
      
      {/* 1. Stats Deck (Neon Style) */}
      <div className="grid grid-cols-3 gap-3">
          <div className="neon-glass rounded-2xl p-4 text-center">
              <p className="text-[7px] font-black text-slate-300 uppercase tracking-widest mb-1">USERS</p>
              <p className="text-2xl font-black text-blue-300 drop-shadow-md">{stats.totalUsers}</p>
          </div>
          <div className="neon-glass rounded-2xl p-4 text-center">
              <p className="text-[7px] font-black text-slate-300 uppercase tracking-widest mb-1">ACTIVE</p>
              <p className="text-2xl font-black text-emerald-300 drop-shadow-md">{stats.activeToday}</p>
          </div>
          <div className="neon-glass rounded-2xl p-4 text-center">
              <p className="text-[7px] font-black text-slate-300 uppercase tracking-widest mb-1">CREDITS</p>
              <p className="text-2xl font-black text-amber-300 drop-shadow-md">{stats.totalCredits}</p>
          </div>
      </div>

      {/* --- BACKUP & RESTORE TOOLBAR --- */}
      <div className="grid grid-cols-2 gap-3 px-1">
          <button 
            onClick={handleExportBackup}
            className="flex-1 py-3 bg-blue-600/20 border border-blue-500/30 rounded-xl text-[8px] font-black uppercase text-blue-200 hover:bg-blue-600 hover:text-white transition-all shadow-lg flex items-center justify-center gap-2"
          >
            📥 BACKUP DATA (JSON)
          </button>
          <label className="flex-1 py-3 bg-amber-600/20 border border-amber-500/30 rounded-xl text-[8px] font-black uppercase text-amber-200 hover:bg-amber-600 hover:text-white transition-all shadow-lg flex items-center justify-center gap-2 cursor-pointer text-center">
            📤 RESTORE DATA
            <input type="file" accept=".json" onChange={handleImportRestore} className="hidden" />
          </label>
      </div>

      {/* 2. Command Bar */}
      <div className="neon-glass rounded-[24px] p-4 flex gap-3 shadow-2xl">
          <input 
            type="text" 
            placeholder="SEARCH ID..." 
            value={search} 
            onChange={(e) => setSearch(e.target.value)}
            className="flex-1 bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-xs font-bold text-white outline-none placeholder:text-slate-500 focus:ring-1 focus:ring-blue-500"
          />
          <button onClick={() => setShowAddModal(true)} className="px-6 py-2 rounded-xl jewel-sapphire jewel-surface text-white text-[9px] font-black uppercase shadow-lg hover:brightness-110 active:scale-95 transition-all">NEW ID</button>
          <button onClick={loadData} className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-slate-300 hover:text-white transition-colors border border-white/10">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><path d="M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"/><path d="M21 3v5h-5"/></svg>
          </button>
      </div>

      {/* 3. User List (Compact & Neon) */}
      <div className="space-y-2">
        {filteredUsers.map(user => (
          <div 
            key={user.id} 
            className={`flex items-center justify-between p-3 rounded-[20px] transition-all border group ${user.isBlocked ? 'bg-rose-950/20 border-rose-500/20' : 'bg-[#0d1117]/80 border-white/5 hover:border-blue-500/30 hover:bg-blue-900/10'}`}
          >
            {/* User Info */}
            <div className="flex-1 min-w-0 pr-4">
                <div className="flex items-center gap-2">
                    <p className={`text-[11px] font-black truncate ${user.isBlocked ? 'text-rose-300' : 'text-white'}`}>{user.name}</p>
                    {user.role === 'ADMIN' && <span className="text-[6px] bg-blue-500/20 text-blue-300 px-1.5 py-0.5 rounded uppercase font-bold tracking-wider">ADM</span>}
                </div>
                <p className="text-[8px] font-bold text-slate-500 uppercase tracking-widest truncate font-mono mt-0.5">{user.id}</p>
            </div>

            {/* Credits Display */}
            <div className="px-4 text-center shrink-0 border-x border-white/5 mx-2">
                <p className={`text-[12px] font-black ${user.isBlocked ? 'text-slate-500' : 'text-emerald-400'}`}>{user.credits}</p>
                <p className="text-[6px] font-bold text-slate-600 uppercase tracking-widest">CRD</p>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-1.5 shrink-0">
                <button onClick={() => addCredits(user.id, 100)} className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 text-[10px] font-black flex items-center justify-center border border-emerald-500/20 hover:bg-emerald-500 hover:text-white transition-all shadow-lg">+</button>
                <button onClick={() => setSelectedUser(user)} className="w-8 h-8 rounded-xl bg-white/5 text-slate-300 flex items-center justify-center hover:text-white border border-white/10 hover:bg-white/10 transition-all">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>
                </button>
                <button onClick={() => toggleBlock(user.id)} className={`w-8 h-8 rounded-xl text-[9px] font-black flex items-center justify-center transition-all border ${user.isBlocked ? 'bg-emerald-500 text-white shadow-lg border-transparent' : 'bg-rose-500/10 text-rose-400 border-rose-500/20 hover:bg-rose-500/20'}`}>
                    {user.isBlocked ? 'U' : 'B'}
                </button>
                <button onClick={() => handleDeleteUser(user.id)} className="w-8 h-8 rounded-xl bg-rose-600/10 text-rose-500 text-[12px] font-black flex items-center justify-center hover:bg-rose-600 hover:text-white transition-all border border-rose-500/20">
                    ×
                </button>
            </div>
          </div>
        ))}
        {filteredUsers.length === 0 && <p className="text-center py-12 text-[9px] font-black text-slate-600 uppercase tracking-widest">No users found</p>}
      </div>

      {/* New User Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-[5000] flex items-center justify-center p-6 bg-black/90 backdrop-blur-xl animate-in zoom-in-95">
           <div className="neon-glass rounded-[32px] w-full max-sm:max-w-sm p-8 space-y-6 shadow-3xl border border-white/10">
              <h3 className="text-xl font-black text-white text-center uppercase tracking-tighter">Create Identity</h3>
              <div className="space-y-4">
                 <input type="text" placeholder="USER ID" value={newUser.id} onChange={e => setKeyData({...newUser, id: e.target.value})} className="w-full bg-black/40 border border-white/10 rounded-2xl p-4 text-xs font-bold text-white outline-none placeholder:text-slate-500 focus:ring-1 focus:ring-blue-500" />
                 <input type="text" placeholder="DISPLAY NAME" value={newUser.name} onChange={e => setKeyData({...newUser, name: e.target.value})} className="w-full bg-black/40 border border-white/10 rounded-2xl p-4 text-xs font-bold text-white outline-none placeholder:text-slate-500 focus:ring-1 focus:ring-blue-500" />
                 <input type="text" placeholder="PASSWORD" value={newUser.password} onChange={e => setKeyData({...newUser, password: e.target.value})} className="w-full bg-black/40 border border-white/10 rounded-2xl p-4 text-xs font-bold text-white outline-none placeholder:text-slate-500 focus:ring-1 focus:ring-blue-500" />
              </div>
              <div className="flex gap-3 pt-2">
                 <button onClick={() => setShowAddModal(false)} className="flex-1 py-3 rounded-2xl bg-white/5 text-slate-400 font-black text-[10px] uppercase hover:bg-white/10 transition-colors">CANCEL</button>
                 <button onClick={handleAddUser} className="flex-1 py-3 rounded-2xl jewel-sapphire jewel-surface text-white font-black text-[10px] uppercase shadow-lg">CREATE ID</button>
              </div>
           </div>
        </div>
      )}

      {/* Logs Modal */}
      {selectedUser && (
        <div className="fixed inset-0 z-[5000] flex items-center justify-center p-6 bg-black/90 backdrop-blur-xl" onClick={() => setSelectedUser(null)}>
           <div className="neon-glass rounded-[40px] w-full max-w-lg p-8 shadow-3xl flex flex-col max-h-[80vh] border border-white/10" onClick={(e) => e.stopPropagation()}>
              <div className="flex justify-between items-center pb-6 border-b border-white/5">
                 <div className="space-y-1">
                    <h3 className="text-xl font-black text-white uppercase tracking-tighter">{selectedUser.name}</h3>
                    <p className="text-[9px] font-bold text-blue-400 uppercase tracking-widest">{selectedUser.id}</p>
                 </div>
                 <button onClick={() => setSelectedUser(null)} className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-all">×</button>
              </div>
              <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 py-4 space-y-2">
                 {logs.filter(l => l.userId === selectedUser.id).reverse().slice(0, 50).map(log => (
                    <div key={log.id} className="p-4 rounded-2xl bg-black/40 border border-white/5 flex justify-between items-start">
                       <div className="min-w-0 flex-1 pr-4">
                          <p className="text-[9px] font-black text-blue-300 uppercase tracking-widest mb-1">{log.toolId}</p>
                          <p className="text-[10px] font-medium text-slate-300 leading-relaxed">{log.details}</p>
                       </div>
                       <p className="text-[8px] font-bold text-slate-500 text-right whitespace-nowrap">{new Date(log.timestamp).toLocaleTimeString()}</p>
                    </div>
                 ))}
                 {logs.filter(l => l.userId === selectedUser.id).length === 0 && <p className="text-center py-12 text-[9px] font-black text-slate-600 uppercase tracking-widest">NO ACTIVITY RECORDED</p>}
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboardView;
