
import React from 'react';

const PlansView: React.FC = () => {
  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
      <div className="rounded-3xl p-8 bg-gradient-to-br from-violet-600 to-indigo-900 shadow-2xl shadow-violet-500/20 text-center">
        <h2 className="text-4xl font-extrabold mb-2 tracking-tighter uppercase">Premium Plans</h2>
        <p className="text-white/70 font-medium tracking-widest text-xs uppercase">Upgrade your AI Media Workflow</p>
      </div>

      {/* Premium Plan 1 */}
      <div className="neon-glass rounded-[40px] p-8 space-y-6 relative overflow-hidden">
        <div className="flex justify-between items-start">
            <h3 className="text-2xl font-bold">Premium (1 Month)</h3>
            <button className="bg-violet-600 px-6 py-2 rounded-2xl font-bold text-sm shadow-lg shadow-violet-600/30 hover:scale-105 transition-transform active:scale-95">BUY NOW</button>
        </div>
        
        <div className="space-y-1">
            <p className="text-3xl font-black text-emerald-400">24000MMK ($6)</p>
            <p className="text-sm text-gray-400">(198 THB)</p>
        </div>

        <div className="grid grid-cols-1 gap-3">
            <div className="bg-violet-500/10 border border-violet-500/20 p-3 rounded-2xl">
                <p className="text-[10px] font-bold text-violet-400 uppercase tracking-widest mb-1">App Shared API</p>
                <p className="text-xs font-medium">Limited 2 times per task a day</p>
            </div>
            <div className="bg-rose-500/10 border border-rose-500/20 p-3 rounded-2xl">
                <p className="text-[10px] font-bold text-rose-400 uppercase tracking-widest mb-1">Your Own API</p>
                <p className="text-xs font-medium">Limited 5 times per task a day</p>
            </div>
        </div>

        <ul className="space-y-4 text-sm text-gray-300">
            <li className="flex items-start gap-3">
                <div className="w-1.5 h-1.5 rounded-full bg-violet-400 mt-1.5 shrink-0"></div>
                <p>အသုံးပြုနိုင်သော Tool များ (စုစုပေါင်း ၆ ခု)</p>
            </li>
            <li className="flex items-start gap-3">
                <div className="w-1.5 h-1.5 rounded-full bg-violet-400 mt-1.5 shrink-0"></div>
                <p>Transcribe, Translate, AI Voice, Content Creator, Sub Generator, SRT Translator</p>
            </li>
            <li className="flex items-start gap-3">
                <div className="w-1.5 h-1.5 rounded-full bg-violet-400 mt-1.5 shrink-0"></div>
                <p>OWN API ဖြင့် Tool အားလုံး တစ်ရက် ၅ ကြိမ်စီ အသုံးပြုခွင့်ရမည်။</p>
            </li>
        </ul>
      </div>

      {/* Top Up Section */}
      <div className="text-center pt-8">
          <h2 className="text-2xl font-black tracking-tighter uppercase mb-2">Credit Top-Up</h2>
          <p className="text-gray-400 text-[10px] uppercase font-bold tracking-widest">Refill credits without full plan</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[
            { crd: 50, mmk: 10000 },
            { crd: 100, mmk: 18000 },
            { crd: 200, mmk: 32000 },
            { crd: 400, mmk: 56000 },
        ].map((pkg) => (
            <div key={pkg.crd} className="neon-glass rounded-3xl p-8 text-center flex flex-col items-center gap-4 hover:border-violet-500/40 transition-colors">
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-widest">Package</p>
                <div className="flex items-baseline gap-2">
                    <span className="text-5xl font-black text-violet-400">{pkg.crd}</span>
                    <span className="text-sm font-bold text-gray-400">CRD</span>
                </div>
                <p className="text-xl font-bold">{pkg.mmk} MMK</p>
                <button className="w-full bg-violet-600/20 border border-violet-500/40 py-4 rounded-2xl font-black text-sm uppercase tracking-tighter hover:bg-violet-600 transition-colors">Buy Package</button>
            </div>
        ))}
      </div>
    </div>
  );
};

export default PlansView;
