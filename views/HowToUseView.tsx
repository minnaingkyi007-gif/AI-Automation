
import React from 'react';
import { ViewType } from '../types';

interface HowToUseViewProps {
  onNavigate: (view: ViewType) => void;
}

const HowToUseView: React.FC<HowToUseViewProps> = ({ onNavigate }) => {
  const steps = [
    {
      number: 1,
      color: 'bg-indigo-600',
      title: 'Media Transcription',
      descMy: "ဗီဒီယို သို့မဟုတ် အသံဖိုင်များကို တင်လိုက်ရုံဖြင့် ကျွန်ုပ်တို့၏ AI က စာသားများကို အလွန်တိကျစွာ ထုတ်ယူပေးပါသည်။ ရလဒ်များကို ချက်ချင်း ကူးယူအသုံးပြုနိုင်ပါသည်။"
    },
    {
      number: 2,
      color: 'bg-emerald-600',
      title: 'Script Translation',
      descMy: "စာသားများကို ထည့်သွင်းပြီး သင်အလိုရှိသော ဘာသာစကားကို ရွေးချယ်ပါ။ စက်ရုပ်ဆန်သော ဘာသာပြန်များထက် လူသားစကားပြောနှင့်တူသော သဘာဝကျပြီး ချောမွေ့သော ဘာသာပြန်ဆိုမှုများကို ကျွန်ုပ်တို့ အထူးပြုပါသည်။"
    },
    {
      number: 3,
      color: 'bg-amber-600',
      title: 'AI Voice & Subtitles',
      descMy: "ရေးသားထားသော စာသားများကို အရည်အသွေးမြင့် AI အသံအဖြစ် ပြောင်းလဲပေးပါသည်။ ပရော်ဖက်ရှင်နယ် အသံဖိုင်များနှင့် မီလီစက္ကန့်အလိုက် တိကျစွာ အချိန်ကိုက်ထားသော SRT စာတန်းထိုးဖိုင်များကို ဖန်တီးနိုင်ပါသည်။"
    },
    {
      number: 4,
      color: 'bg-purple-600',
      title: 'Subtitle Alignment',
      descMy: "သင့်တွင် အသံဖိုင်နှင့် ၎င်း၏ စာသားရှိပြီးသားဖြစ်ပါက၊ ဤကိရိယာက ၎င်းတို့ကို အချိန်ကိုက် တိကျစွာ ညှိပေးပါမည်။ စကားပြောပုံစံနှင့် အချိန်ကိုက် တိကျသော ပရော်ဖက်ရှင်နယ် SRT ဖိုင်တစ်ခုကို ထုတ်ပေးပါမည်။"
    }
  ];

  return (
    <div className="animate-in fade-in slide-in-from-bottom-6 duration-1000 pb-24">
      <div className="bg-gradient-to-b from-blue-900/50 to-transparent px-8 py-12 text-center mb-8 border-b border-white/5 backdrop-blur-xl rounded-t-[40px]">
          <h2 className="text-xl font-black tracking-[0.4em] text-white uppercase">TRANSCRIPT MASTER GUIDE</h2>
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-3">KNOW YOUR TOOLS</p>
      </div>

      <div className="max-w-3xl mx-auto space-y-6">
        {steps.map((step) => (
          <div key={step.number} className="group neon-glass rounded-[32px] p-6 flex gap-6 items-start transition-all border border-white/5">
            <div className={`w-12 h-12 rounded-2xl ${step.color} jewel-surface flex items-center justify-center text-white font-black text-xl shrink-0 shadow-2xl`}>
              {step.number}
            </div>
            
            <div className="space-y-3 flex-1">
              <h3 className="text-lg font-black text-slate-100 tracking-tight leading-tight uppercase">{step.title}</h3>
              <p className="text-[13px] font-bold text-slate-400 leading-relaxed text-left">
                {step.descMy}
              </p>
            </div>
          </div>
        ))}

        <div className="flex justify-center gap-12 text-[11px] font-black uppercase tracking-[0.4em] py-16 border-t border-white/5">
          <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="text-slate-500 hover:text-white transition-all">TOP ▴</button>
          <button onClick={() => onNavigate(ViewType.HOME)} className="text-blue-500 hover:text-blue-400 transition-all underline underline-offset-8">BACK HOME</button>
        </div>
      </div>
    </div>
  );
};

export default HowToUseView;
