
import React, { useState, useEffect } from 'react';
import { User, ActivityLog, ToolConfig } from './types';
import { db, PlanSettings } from './supabaseService';
import { TOOLS } from './constants';

const AdminDashboardView: React.FC = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [search, setSearch] = useState('');
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newUser, setKeyData] = useState({ id: '', name: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({ totalUsers: 0, activeToday: 0, totalCredits: 0 });

  // Tool Config Management
  const [showToolModal, setShowToolModal] = useState(false);
  const [toolConfigs, setToolConfigs] = useState<ToolConfig[]>([]);
  const [editingTool, setEditingTool] = useState<ToolConfig | null>(null);

  // Plan Management
  const [showPlanModal, setShowPlanModal] = useState(false);
  const [planSettings, setPlanSettings] = useState<PlanSettings | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const u = await db.getUsers();
      const l = await db.getLogs();
      const tc = await db.getToolConfigs();
      const ps = await db.getPlanSettings();
      setUsers(u || []);
      setLogs(l || []);
      setToolConfigs(tc || []);
      setPlanSettings(ps);
      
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

  const handleSaveToolConfig = async () => {
    if (!editingTool) return;
    setLoading(true);
    try {
      await db.upsertToolConfig(editingTool);
      setEditingTool(null);
      await loadData();
      alert("✅ Tool စာသားများကို သိမ်းဆည်းပြီးပါပြီ။");
    } catch (e) { alert("Error saving tool config"); } finally { setLoading(false); }
  };

  const handleSavePlanSettings = async () => {
    if (!planSettings) return;
    setLoading(true);
    try {
      await db.upsertPlanSettings(planSettings);
      setShowPlanModal(false);
      alert("✅ Plan Page မှ စာသားများကို အောင်မြင်စွာ ပြင်ဆင်ပြီးပါပြီ။");
    } catch (e) { alert("Error updating plans"); } finally { setLoading(false); }
  };

  const addCredits = async (userId: string, amount: number) => {
    const user = users.find(u => u.id === userId);
    if (user) {
      const updated = { ...user, credits: (user.credits || 0) + amount };
      await db.upsertUser(updated);
      await loadData();
    }
  };

  const filteredUsers = (users || []).filter(u => {
    if (!u || !u.id) return false;
    const s = search.toLowerCase();
    return u.id.toLowerCase().includes(s) || (u.name || "").toLowerCase().includes(s);
  });

  return (
    <div className="space-y-6 pb-40 animate-in fade-in duration-500 max-w-3xl mx-auto px-1">
      {/* Stats Deck */}
      <div className="grid grid-cols-3 gap-3">
          <div className="neon-glass rounded-2xl p-4 text-center"><p className="text-[7px] font-black text-slate-300 uppercase tracking-widest mb-1">USERS</p><p className="text-2xl font-black text-blue-300">{stats.totalUsers}</p></div>
          <div className="neon-glass rounded-2xl p-4 text-center"><p className="text-[7px] font-black text-slate-300 uppercase tracking-widest mb-1">ACTIVE</p><p className="text-2xl font-black text-emerald-300">{stats.activeToday}</p></div>
          <div className="neon-glass rounded-2xl p-4 text-center"><p className="text-[7px] font-black text-slate-300 uppercase tracking-widest mb-1">CREDITS</p><p className="text-2xl font-black text-amber-300">{stats.totalCredits}</p></div>
      </div>

      {/* Toolbar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 px-1">
          <button onClick={() => setShowToolModal(true)} className="py-4 bg-emerald-600/20 border border-emerald-500/30 rounded-2xl text-[10px] font-black uppercase text-emerald-200 shadow-lg flex items-center justify-center gap-2">🛠️ MANAGE TOOLS</button>
          <button onClick={() => {
              // Fix: Added missing properties to satisfy PlanSettings interface
              if (!planSettings) setPlanSettings({
                id: 'plan_v3',
                headerTitle: 'PREMIUM PLANS', headerTitleColor: '#ffffff',
                headerSub: 'Upgrade your AI Media Workflow', headerSubColor: '#ffffff99',
                headerBg: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 50%, #6b21a8 100%)',
                
                pPlusTitle: 'Premium+ (1 Month)', pPlusTitleColor: '#ffffff',
                pPlusPrice: '52000MMK (13$) (425THB)', pPlusPriceColor: '#34d399',
                pPlusAppApi: 'Limited 30 times per task a day', pPlusOwnApi: 'Unlimited', 
                pPlusFeatures: 'Video Recap အပါအဝင် Tool အားလုံးအသုံးပြုနိုင်ပါတယ်။\nဒါ့အပြင် နောက်ထပ်တိုးမည့် Tool အားလုံးကိုပါ အသုံးပြုခွင့်ရပါမည်။', 
                pPlusTextColor: '#cbd5e1',
                
                pTitle: 'Premium (1 Month)', pTitleColor: '#ffffff',
                pPrice: '32000MMK (8$) (264THB)', pPriceColor: '#34d399',
                pAppApi: 'Limited 3 times per task a day', pOwnApi: 'Limited 5 times per task a day', 
                pFeatures: 'အသုံးပြုနိုင်သော Tool များ (စုစုပေါင်း ၆ခု)\n• Transcribe, Translate, Ai Voice, Content Creator, Sub Generator, SRT Translator', 
                pTextColor: '#cbd5e1',
                
                topUpTitle: 'OR TOP UP CREDITS', topUpTitleColor: '#64748b',
                topUpPackages: [
                  { credits: 50, rate: '200 MMK / CRD', price: '10000 MMK', priceColor: '#10b981' },
                  { credits: 100, rate: '180 MMK / CRD', price: '18000 MMK', priceColor: '#10b981' },
                  { credits: 200, rate: '160 MMK / CRD', price: '32000 MMK', priceColor: '#10b981' },
                  { credits: 400, rate: '140 MMK / CRD', price: '56000 MMK', priceColor: '#10b981' },
                ],
                
                recTitle: 'OUR RECOMMENDATION', recTitleColor: '#ffffff',
                recText: 'Tool အားလုံးအသုံးပြုချိန်မှာ Daily Limit ပိုရဖို့နဲ့ Credit အသုံးပြုခြင်းကနေရှောင်ရှားနိုင်ဖို့ OWN API ထုတ်ပြီး Tool ကို အသုံးပြုတာမျိုးလုပ်နိုင်ပါတယ်။', 
                recTextColor: '#ffffff',
                recBg: '#4338ca',
                
                rulesTitle: 'SUBSCRIPTION RULES', rulesTitleColor: '#94a3b8',
                rulesText: 'Tool တွေသုံးတဲ့အခါ APP API နဲ့ OWN API ဆိုပြီး သုံးလို့ရတဲ့နေရာနှစ်ခုရှိပါတယ်။',
                rulesTextColor: '#cbd5e1',
                
                kpayNumber: '09951952802', kpayName: 'NAY WIN KYAW',
                waveNumber: '09967793288', waveName: 'NAY WIN',
                thaiBankName: 'Krungsri Bank (BAY)', thaiBankAcc: '0874055798', thaiBankHolder: 'MISS SANDAR THANT ZIN',
                messengerLink: 'https://m.me/NAYWIN2027',
                messengerLink2: 'https://m.me/koyeswan.tds'
              });
              setShowPlanModal(true);
          }} className="py-4 bg-purple-600/20 border border-purple-500/30 rounded-2xl text-[10px] font-black uppercase text-purple-200 shadow-lg flex items-center justify-center gap-2">💎 MANAGE PLANS</button>
          <button onClick={loadData} className="py-4 bg-slate-600/20 border border-slate-500/30 rounded-2xl text-[10px] font-black uppercase text-slate-200 shadow-lg flex items-center justify-center gap-2">🔄 RELOAD DATA</button>
      </div>

      <div className="neon-glass rounded-[24px] p-4 flex gap-3 shadow-2xl border border-white/5">
          <input type="text" placeholder="SEARCH ID OR NAME..." value={search} onChange={(e) => setSearch(e.target.value)} className="flex-1 bg-black/40 border border-white/10 rounded-xl px-4 py-3 text-xs font-bold text-white outline-none focus:ring-1 focus:ring-blue-500" />
          <button onClick={() => setShowAddModal(true)} className="px-6 py-2 rounded-xl jewel-sapphire jewel-surface text-white text-[9px] font-black uppercase shadow-lg">NEW ID</button>
      </div>

      <div className="space-y-2">
        {filteredUsers.map(user => (
          <div key={user.id} className="flex items-center justify-between p-3 rounded-[20px] bg-[#0d1117]/80 border border-white/5 hover:border-blue-500/30 transition-all">
            <div className="flex-1 min-w-0 pr-4 pl-2">
                <p className="text-[11px] font-black text-white truncate">{user.name}</p>
                <p className="text-[8px] font-bold text-slate-500 uppercase tracking-widest truncate">{user.id}</p>
            </div>
            <div className="px-4 text-center shrink-0 border-x border-white/5 mx-2"><p className="text-[12px] font-black text-emerald-400">{user.credits}</p><p className="text-[6px] font-bold text-slate-600 uppercase tracking-widest">CRD</p></div>
            <div className="flex items-center gap-1.5 shrink-0"><button onClick={() => addCredits(user.id, 100)} className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-400 font-black flex items-center justify-center border border-emerald-500/20 hover:bg-emerald-500 hover:text-white transition-all">+</button></div>
          </div>
        ))}
      </div>

      {/* MANAGE PLAN MODAL */}
      {showPlanModal && planSettings && (
        <div className="fixed inset-0 z-[6000] flex items-center justify-center p-6 bg-black/95 backdrop-blur-xl animate-in fade-in">
           <div className="neon-glass rounded-[40px] w-full max-w-2xl p-8 shadow-3xl border border-white/10 flex flex-col max-h-[90vh]">
              <div className="flex justify-between items-center mb-6">
                 <h3 className="text-2xl font-black text-white uppercase tracking-tighter">Edit Plans Page Text</h3>
                 <button onClick={() => setShowPlanModal(false)} className="text-slate-400 hover:text-white text-3xl font-light">×</button>
              </div>
              <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 space-y-6 pb-4">
                 {/* Page Header */}
                 <div className="p-5 rounded-2xl bg-white/5 border border-white/5 space-y-4">
                    <h4 className="text-[10px] font-black text-blue-400 uppercase tracking-widest border-b border-white/5 pb-2">PAGE HEADER</h4>
                    <div className="grid grid-cols-1 gap-4">
                       <div className="space-y-1.5"><label className="text-[8px] font-black text-slate-500 uppercase ml-1">Main Title</label><input value={planSettings.headerTitle} onChange={e => setPlanSettings({...planSettings, headerTitle: e.target.value})} className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-xs text-white outline-none focus:border-blue-500/50" /></div>
                       <div className="space-y-1.5"><label className="text-[8px] font-black text-slate-500 uppercase ml-1">Subtitle</label><input value={planSettings.headerSub} onChange={e => setPlanSettings({...planSettings, headerSub: e.target.value})} className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-xs text-white outline-none focus:border-blue-500/50" /></div>
                    </div>
                 </div>
                 
                 {/* Premium+ */}
                 <div className="p-5 rounded-2xl bg-white/5 border border-white/5 space-y-4">
                    <h4 className="text-[10px] font-black text-indigo-400 uppercase tracking-widest border-b border-white/5 pb-2">PREMIUM+ PLAN (CARD 1)</h4>
                    <div className="grid grid-cols-2 gap-3">
                       <div className="space-y-1"><label className="text-[7px] text-slate-500 ml-1">Plan Title</label><input value={planSettings.pPlusTitle} onChange={e => setPlanSettings({...planSettings, pPlusTitle: e.target.value})} className="bg-black/40 border border-white/10 rounded-xl p-3 text-xs text-white w-full" /></div>
                       <div className="space-y-1"><label className="text-[7px] text-slate-500 ml-1">Price Text</label><input value={planSettings.pPlusPrice} onChange={e => setPlanSettings({...planSettings, pPlusPrice: e.target.value})} className="bg-black/40 border border-white/10 rounded-xl p-3 text-xs text-white w-full" /></div>
                       <div className="space-y-1"><label className="text-[7px] text-slate-500 ml-1">App Shared API Info</label><input value={planSettings.pPlusAppApi} onChange={e => setPlanSettings({...planSettings, pPlusAppApi: e.target.value})} className="bg-black/40 border border-white/10 rounded-xl p-3 text-xs text-white w-full" /></div>
                       <div className="space-y-1"><label className="text-[7px] text-slate-500 ml-1">Own API Info</label><input value={planSettings.pPlusOwnApi} onChange={e => setPlanSettings({...planSettings, pPlusOwnApi: e.target.value})} className="bg-black/40 border border-white/10 rounded-xl p-3 text-xs text-white w-full" /></div>
                    </div>
                    <div className="space-y-1.5"><label className="text-[8px] font-black text-slate-500 uppercase ml-1">Plan Features (One per line)</label><textarea value={planSettings.pPlusFeatures} onChange={e => setPlanSettings({...planSettings, pPlusFeatures: e.target.value})} className="w-full h-32 bg-black/40 border border-white/10 rounded-xl p-3 text-xs text-white resize-none outline-none" placeholder="Feature 1&#10;Feature 2..." /></div>
                 </div>

                 {/* Premium */}
                 <div className="p-5 rounded-2xl bg-white/5 border border-white/5 space-y-4">
                    <h4 className="text-[10px] font-black text-amber-400 uppercase tracking-widest border-b border-white/5 pb-2">PREMIUM PLAN (CARD 2)</h4>
                    <div className="grid grid-cols-2 gap-3">
                       <div className="space-y-1"><label className="text-[7px] text-slate-500 ml-1">Plan Title</label><input value={planSettings.pTitle} onChange={e => setPlanSettings({...planSettings, pTitle: e.target.value})} className="bg-black/40 border border-white/10 rounded-xl p-3 text-xs text-white w-full" /></div>
                       <div className="space-y-1"><label className="text-[7px] text-slate-500 ml-1">Price Text</label><input value={planSettings.pPrice} onChange={e => setPlanSettings({...planSettings, pPrice: e.target.value})} className="bg-black/40 border border-white/10 rounded-xl p-3 text-xs text-white w-full" /></div>
                       <div className="space-y-1"><label className="text-[7px] text-slate-500 ml-1">App Shared API Info</label><input value={planSettings.pAppApi} onChange={e => setPlanSettings({...planSettings, pAppApi: e.target.value})} className="bg-black/40 border border-white/10 rounded-xl p-3 text-xs text-white w-full" /></div>
                       <div className="space-y-1"><label className="text-[7px] text-slate-500 ml-1">Own API Info</label><input value={planSettings.pOwnApi} onChange={e => setPlanSettings({...planSettings, pOwnApi: e.target.value})} className="bg-black/40 border border-white/10 rounded-xl p-3 text-xs text-white w-full" /></div>
                    </div>
                    <div className="space-y-1.5"><label className="text-[8px] font-black text-slate-500 uppercase ml-1">Plan Features (One per line)</label><textarea value={planSettings.pFeatures} onChange={e => setPlanSettings({...planSettings, pFeatures: e.target.value})} className="w-full h-32 bg-black/40 border border-white/10 rounded-xl p-3 text-xs text-white resize-none outline-none" placeholder="Feature 1&#10;Feature 2..." /></div>
                 </div>

                 {/* Recommendation & Rules */}
                 <div className="p-5 rounded-2xl bg-white/5 border border-white/5 space-y-4">
                    <h4 className="text-[10px] font-black text-emerald-400 uppercase tracking-widest border-b border-white/5 pb-2">RECOMMENDATION & RULES</h4>
                    <div className="space-y-3">
                        <div className="space-y-1.5"><label className="text-[8px] font-black text-slate-500 uppercase ml-1">Rec Title</label><input value={planSettings.recTitle} onChange={e => setPlanSettings({...planSettings, recTitle: e.target.value})} className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-xs text-white outline-none" /></div>
                        <div className="space-y-1.5"><label className="text-[8px] font-black text-slate-500 uppercase ml-1">Recommendation Text</label><textarea value={planSettings.recText} onChange={e => setPlanSettings({...planSettings, recText: e.target.value})} className="w-full h-24 bg-black/40 border border-white/10 rounded-xl p-3 text-xs text-white resize-none outline-none" /></div>
                        <div className="space-y-1.5"><label className="text-[8px] font-black text-slate-500 uppercase ml-1">Rules Title</label><input value={planSettings.rulesTitle} onChange={e => setPlanSettings({...planSettings, rulesTitle: e.target.value})} className="w-full bg-black/40 border border-white/10 rounded-xl p-3 text-xs text-white outline-none" /></div>
                        <div className="space-y-1.5"><label className="text-[8px] font-black text-slate-500 uppercase ml-1">Rules List (One per line)</label><textarea value={planSettings.rulesText} onChange={e => setPlanSettings({...planSettings, rulesText: e.target.value})} className="w-full h-40 bg-black/40 border border-white/10 rounded-xl p-3 text-xs text-white resize-none outline-none" /></div>
                    </div>
                 </div>
              </div>
              <div className="pt-6 flex gap-3">
                 <button onClick={() => setShowPlanModal(false)} className="flex-1 py-4 rounded-2xl bg-white/5 text-slate-400 font-black text-[10px] uppercase transition-all hover:bg-white/10">CANCEL</button>
                 <button onClick={handleSavePlanSettings} className="flex-1 py-4 rounded-2xl jewel-sapphire jewel-surface text-white font-black text-[10px] uppercase shadow-lg shadow-blue-500/20 active:scale-95 transition-all">UPDATE ALL PLAN TEXTS</button>
              </div>
           </div>
        </div>
      )}

      {/* MANAGE TOOL MODAL */}
      {showToolModal && (
        <div className="fixed inset-0 z-[5000] flex items-center justify-center p-6 bg-black/95 backdrop-blur-xl animate-in fade-in">
           <div className="neon-glass rounded-[40px] w-full max-w-2xl p-8 shadow-3xl border border-white/10 flex flex-col max-h-[90vh]">
              <div className="flex justify-between items-center mb-6">
                 <h3 className="text-2xl font-black text-white uppercase tracking-tighter">Manage Tool Content</h3>
                 <button onClick={() => setShowToolModal(false)} className="text-slate-400 hover:text-white text-3xl font-light">×</button>
              </div>
              <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 space-y-6">
                {TOOLS.map(tool => {
                  const config = toolConfigs.find(c => c.id === tool.id) || { id: tool.id, name: tool.name, nameMy: tool.nameMy, description: tool.description, descriptionMy: tool.descriptionMy, howToUseMy: '', proTipsMy: '' };
                  const isEditing = editingTool?.id === tool.id;
                  return (
                    <div key={tool.id} className="p-6 rounded-3xl bg-white/5 border border-white/5 space-y-4">
                       <div className="flex justify-between items-center">
                          <p className="font-black text-sm text-white uppercase">{tool.name}</p>
                          {!isEditing ? <button onClick={() => setEditingTool(config)} className="px-4 py-1.5 rounded-xl bg-blue-600/20 text-blue-300 text-[10px] font-black uppercase hover:bg-blue-600 hover:text-white">EDIT</button> : <div className="flex gap-2"><button onClick={() => setEditingTool(null)} className="px-4 py-1.5 rounded-xl bg-rose-600/20 text-rose-300 text-[10px] font-black uppercase">CANCEL</button><button onClick={handleSaveToolConfig} className="px-4 py-1.5 rounded-xl bg-emerald-600 text-white text-[10px] font-black uppercase">SAVE</button></div>}
                       </div>
                       {isEditing && (
                         <div className="grid grid-cols-1 gap-4">
                            <div className="grid grid-cols-2 gap-3">
                                <input value={editingTool.nameMy} onChange={e => setEditingTool({...editingTool, nameMy: e.target.value})} className="bg-black/40 border border-white/10 rounded-xl p-3 text-xs text-white outline-none" placeholder="Name (My)" />
                                <input value={editingTool.descriptionMy} onChange={e => setEditingTool({...editingTool, descriptionMy: e.target.value})} className="bg-black/40 border border-white/10 rounded-xl p-3 text-xs text-white outline-none" placeholder="Desc (My)" />
                            </div>
                            <textarea value={editingTool.howToUseMy} onChange={e => setEditingTool({...editingTool, howToUseMy: e.target.value})} placeholder="How to use (Line by line)" className="w-full h-32 bg-black/40 border border-white/10 rounded-xl p-3 text-xs text-white resize-none outline-none" />
                            <textarea value={editingTool.proTipsMy} onChange={e => setEditingTool({...editingTool, proTipsMy: e.target.value})} placeholder="Pro Tips (Line by line)" className="w-full h-32 bg-black/40 border border-white/10 rounded-xl p-3 text-xs text-white resize-none outline-none" />
                         </div>
                       )}
                    </div>
                  );
                })}
              </div>
           </div>
        </div>
      )}

      {/* Add User Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-[5000] flex items-center justify-center p-6 bg-black/90 backdrop-blur-xl animate-in zoom-in-95">
           <div className="neon-glass rounded-[32px] w-full max-sm:max-w-sm p-8 space-y-6 shadow-3xl border border-white/10">
              <h3 className="text-xl font-black text-white text-center uppercase tracking-tighter">Create Identity</h3>
              <div className="space-y-4">
                 <input type="text" placeholder="USER ID" value={newUser.id} onChange={e => setKeyData({...newUser, id: e.target.value})} className="w-full bg-black/40 border border-white/10 rounded-2xl p-4 text-xs font-bold text-white outline-none placeholder:text-slate-500 focus:ring-1 focus:ring-blue-500 shadow-inner" />
                 <input type="text" placeholder="PASSWORD" value={newUser.password} onChange={e => setKeyData({...newUser, password: e.target.value})} className="w-full bg-black/40 border border-white/10 rounded-2xl p-4 text-xs font-bold text-white outline-none focus:ring-1 focus:ring-blue-500 shadow-inner" />
              </div>
              <div className="flex gap-3 pt-2">
                 <button onClick={() => setShowAddModal(false)} className="flex-1 py-3 rounded-2xl bg-white/5 text-slate-400 font-black text-[10px] uppercase hover:bg-white/10">CANCEL</button>
                 <button onClick={async () => { if(newUser.id && newUser.password) { await db.upsertUser({ id: newUser.id, name: 'User', role: 'USER', credits: 10, dailyUsage: {}, lastLogin: 0, devices: [], isBlocked: false, joinedAt: Date.now(), password: newUser.password }); setShowAddModal(false); loadData(); } }} className="flex-1 py-3 rounded-2xl jewel-sapphire jewel-surface text-white font-black text-[10px] uppercase shadow-lg">CREATE ID</button>
              </div>
           </div>
        </div>
      )}

      {/* Logs Modal */}
      {selectedUser && (
        <div className="fixed inset-0 z-[5000] flex items-center justify-center p-6 bg-black/90 backdrop-blur-xl" onClick={() => setSelectedUser(null)}>
           <div className="neon-glass rounded-[40px] w-full max-w-lg p-8 shadow-3xl flex flex-col max-h-[80vh] border border-white/10" onClick={(e) => e.stopPropagation()}>
              <div className="flex justify-between items-center pb-6 border-b border-white/5">
                 <div className="space-y-1"><h3 className="text-xl font-black text-white uppercase tracking-tighter">{selectedUser.name}</h3><p className="text-[9px] font-bold text-blue-400 uppercase tracking-widest">{selectedUser.id}</p></div>
                 <button onClick={() => setSelectedUser(null)} className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-slate-400 hover:text-white transition-all">×</button>
              </div>
              <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 py-4 space-y-2">
                 {logs.filter(l => l.userId === selectedUser.id).reverse().slice(0, 50).map(log => (
                    <div key={log.id} className="p-4 rounded-2xl bg-black/40 border border-white/5 flex justify-between items-start">
                       <div className="min-w-0 flex-1 pr-4"><p className="text-[9px] font-black text-blue-300 uppercase tracking-widest mb-1">{log.toolId}</p><p className="text-[10px] font-medium text-slate-300 leading-relaxed">{log.details}</p></div>
                       <p className="text-[8px] font-bold text-slate-500 text-right">{new Date(log.timestamp).toLocaleTimeString()}</p>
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
