
import React, { useState, useEffect } from 'react';
import { generateStory, generateThumbnail } from '../services/geminiService';

const LANGUAGES = [
  "BURMESE", "ENGLISH", "JAPANESE", "KOREAN", "CHINESE (SIMPLIFIED)", 
  "CHINESE (TRADITIONAL)", "THAI", "VIETNAMESE", "HINDI", "INDONESIAN", 
  "MALAY", "FRENCH", "GERMAN", "SPANISH", "ITALIAN", "RUSSIAN", 
  "PORTUGUESE", "ARABIC", "TURKISH", "BENGALI", "PUNJABI", "TELUGU", 
  "MARATHI", "TAMIL", "URDU", "GUJARATI", "KANNADA", "MALAYALAM", 
  "FILIPINO", "KHMER", "LAO", "AFRIKAANS", "ALBANIAN", "AMHARIC", 
  "ARMENIAN", "AZERBAIJANI", "BASQUE", "BELARUSIAN", "BOSNIAN", 
  "BULGARIAN", "CATALAN", "CROATIAN", "CZECH", "DANISH", "DUTCH", 
  "ESTONIAN", "FINNISH", "GALICIAN", "GEORGIAN", "GREEK", "HEBREW", 
  "HUNGARIAN", "ICELANDIC", "IRISH", "KAZAKH", "KYRGYZ", "LATVIAN", 
  "LITHUANIAN", "MACEDONIAN", "MALAGASY", "MALTESE", "MONGOLIAN", 
  "NEPALI", "NORWEGIAN", "PERSIAN", "POLISH", "ROMANIAN", "SERBIAN", 
  "SINHALA", "SLOVAK", "SLOVENIAN", "SOMALI", "SWAHILI", "SWEDISH", 
  "TAJIK", "UKRAINIAN", "UZBEK", "ZULU", "XHOSA", "YORUBA", "IGBO"
];

const CATEGORIES = [
  "EDUCATION", "TECHNOLOGY", "HISTORY", "HEALTH", "BUSINESS", "STARTUP", 
  "FINANCE", "MOTIVATION", "LIFESTYLE", "TRAVEL", "FOOD", "MOVIES", 
  "MUSIC", "SPORTS", "RELATIONSHIP", "NEWS", "CAREER", "MARKETING", 
  "GAMING", "AI", "STORYTELLING", "PHILOSOPHY", "GENERAL KNOWLEDGE"
];

const FINE_TUNE_GROUPS = {
  "GROUP A: နောက်ခံ": [
    { label: "အသုံးပြုပုံ", value: "USAGE" },
    { label: "သမိုင်း", value: "HISTORY" },
    { label: "ခေတ်ကာလ", value: "ERA" }
  ],
  "GROUP B: အဓိက": [
    { label: "နမူနာများ", value: "EXAMPLES" },
    { label: "ပြဿနာ", value: "PROBLEM" },
    { label: "ပုဂ္ဂိုလ်များ", value: "FIGURES" },
    { label: "အငြင်းပွားဖွယ်", value: "CONTROVERSIAL" }
  ],
  "GROUP C: အကြံပြုချက်": [
    { label: "အမှားများ", value: "MISTAKES" },
    { label: "အောင်မြင်မှု", value: "SUCCESS" },
    { label: "မှတ်တိုင်များ", value: "MILESTONES" },
    { label: "ပရိသတ်", value: "AUDIENCE" }
  ],
  "GROUP D: နိဂုံး": [
    { label: "သင်ခန်းစာ", value: "LESSON" },
    { label: "လက်တွေ့", value: "PRACTICAL" },
    { label: "အနာဂတ်", value: "FUTURE" },
    { label: "မှတ်သားဖွယ်", value: "TAKEAWAYS" }
  ]
};

const CreatorView: React.FC = () => {
  const [apiType, setApiType] = useState<'app' | 'own'>('app');
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('master_creator_api_key') || '');
  const [language, setLanguage] = useState('BURMESE');
  const [category, setCategory] = useState('EDUCATION');
  const [topic, setTopic] = useState('');
  const [contentType, setContentType] = useState<'TEXT' | 'VIDEO SCRIPT'>('VIDEO SCRIPT');
  const [voice, setVoice] = useState<'MALE' | 'FEMALE'>('MALE');
  const [withImage, setWithImage] = useState(false);
  const [seoViral, setSeoViral] = useState(true);
  const [flowControl, setFlowControl] = useState<'Punchy' | 'Detailed'>('Punchy');
  const [selectedChips, setSelectedChips] = useState<string[]>([]);
  
  const [result, setResult] = useState('');
  const [generatedImg, setGeneratedImg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    localStorage.setItem('master_creator_api_key', apiKey);
  }, [apiKey]);

  const toggleChip = (val: string) => {
    setSelectedChips(prev => prev.includes(val) ? prev.filter(c => c !== val) : [...prev, val]);
  };

  const handleGenerate = async () => {
    if (!topic) return;
    setLoading(true);
    setResult('');
    setGeneratedImg(null);
    try {
      const prompt = `
        Task: Create a high-quality ${contentType} in ${language} language.
        Category: ${category}
        Main Topic: ${topic}
        Fine-tune Directives: ${selectedChips.join(', ')}
        Narrative Flow Style: ${flowControl === 'Punchy' ? 'Extremely direct, viral hooks, minimal fluff' : 'Detailed, explanatory, thorough coverage'}
        Creator Voice Perspective: ${voice}
        ${seoViral ? "Include Viral SEO optimization, trending keywords, and engaging hashtags." : ""}
        
        STRICT RULES:
        1. If language is BURMESE, use natural spoken/conversational style (စကားပြောဟန်).
        2. Format: ${contentType === 'VIDEO SCRIPT' ? 'Scene-by-scene script with visual cues' : 'Structured blog post with headings'}.
        3. No meta-talk. Only output the final content result.
      `;
      
      const customApiKey = apiType === 'own' ? apiKey : undefined;
      // Fix: Pass customKey to generateStory
      const response = await generateStory(prompt, customApiKey);
      setResult(response || '');

      if (withImage) {
        const imagePrompt = `A professional cinematic ${category} thumbnail for: ${topic}. Style: Vivid, Neon, High-contrast, Visual masterpiece. No text overlay.`;
        // Fix: Corrected generateThumbnail call to match the 3-argument signature (prompt, customKey, options)
        const imgResult = await generateThumbnail(imagePrompt, customApiKey);
        if (imgResult) {
          setGeneratedImg(imgResult);
        }
      }

    } catch (e) {
      console.error(e);
      alert("Generation failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-700 pb-24 px-1">
      
      {/* API Switcher */}
      <div className="flex bg-slate-900/60 backdrop-blur-3xl p-1 rounded-xl border border-white/10 shadow-2xl max-w-[260px] mx-auto">
        <button onClick={() => setApiType('app')} className={`flex-1 py-2 rounded-lg font-black text-[8px] uppercase tracking-widest transition-all ${apiType === 'app' ? 'jewel-sapphire text-white shadow-lg' : 'text-slate-600'}`}>APP API 🔒</button>
        <button onClick={() => setApiType('own')} className={`flex-1 py-2 rounded-lg font-black text-[8px] uppercase tracking-widest transition-all ${apiType === 'own' ? 'jewel-diamond text-blue-950' : 'text-slate-600'}`}>OWN API</button>
      </div>

      {apiType === 'own' && (
        <div className="neon-glass rounded-xl p-2 border border-white/5 space-y-1 max-w-sm mx-auto animate-in zoom-in-95 duration-300">
            <h4 className="text-[6px] font-black text-slate-600 uppercase tracking-widest ml-1">GEMINI API KEY</h4>
            <input type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="Paste Private Key..." className="w-full bg-black/40 border border-white/5 rounded-lg p-2 text-[10px] font-bold text-white outline-none focus:ring-1 focus:ring-blue-500 placeholder:text-slate-800" />
        </div>
      )}

      <div className="neon-glass rounded-[32px] p-5 space-y-5 border border-white/5 shadow-[0_0_50px_rgba(0,0,0,1)] relative overflow-hidden">
        {/* Header Section */}
        <div className="flex justify-between items-center px-1">
            <div className="space-y-0.5">
              <h2 className="text-xl font-black tracking-tighter text-white">CREATOR <span className="text-blue-500">MASTER</span></h2>
              <p className="text-[8px] font-black text-slate-600 uppercase tracking-[0.3em]">AI CONTENT FACTORY</p>
            </div>
            <div className="w-10 h-10 rounded-xl jewel-gold flex items-center justify-center shadow-xl shadow-amber-900/40">
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            </div>
        </div>

        {/* Basic Config */}
        <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
                <label className="text-[7px] font-black text-slate-600 uppercase tracking-widest ml-1">LANGUAGE</label>
                <select value={language} onChange={e => setLanguage(e.target.value)} className="w-full bg-slate-900/60 border border-white/5 rounded-xl p-3 text-[10px] font-black text-white outline-none focus:ring-1 focus:ring-blue-500 uppercase cursor-pointer">
                    {LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
                </select>
            </div>
            <div className="space-y-1">
                <label className="text-[7px] font-black text-slate-600 uppercase tracking-widest ml-1">CATEGORY</label>
                <select value={category} onChange={e => setCategory(e.target.value)} className="w-full bg-slate-900/60 border border-white/5 rounded-xl p-3 text-[10px] font-black text-white outline-none focus:ring-1 focus:ring-blue-500 uppercase cursor-pointer">
                    {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
            </div>
        </div>

        {/* Topic Input */}
        <div className="space-y-1.5">
            <div className="flex justify-between items-center px-1">
                <label className="text-[7px] font-black text-slate-600 uppercase tracking-widest">TOPIC DESCRIPTION</label>
                <span className="text-[7px] font-black text-blue-500/50">{topic.length}/2500</span>
            </div>
            <textarea 
                value={topic}
                onChange={e => setTopic(e.target.value)}
                placeholder="Ex: Why reading books daily is important for your future success..."
                className="w-full h-28 bg-slate-900/40 border border-white/5 rounded-[24px] p-4 text-[12px] font-medium text-white outline-none focus:ring-1 focus:ring-blue-500 transition-all placeholder:text-slate-700 resize-none custom-scrollbar shadow-inner"
            />
        </div>

        {/* Fine-Tune Section */}
        <div className="space-y-4 bg-white/[0.02] p-4 rounded-[24px] border border-white/5 shadow-inner">
            <div className="space-y-0.5">
                <h3 className="text-[9px] font-black text-blue-400 uppercase tracking-[0.2em] flex items-center gap-2">
                    <div className="w-1.5 h-3 bg-blue-600 rounded-full"></div> FINE-TUNE
                </h3>
            </div>
            
            <div className="space-y-3">
                {Object.entries(FINE_TUNE_GROUPS).map(([group, chips]) => (
                    <div key={group} className="space-y-1.5">
                        <div className="flex items-center gap-1.5 mb-0.5">
                             <div className="w-1.5 h-[1px] bg-slate-800"></div>
                             <p className="text-[6px] font-black text-slate-500 uppercase tracking-widest">{group}</p>
                        </div>
                        <div className="flex flex-wrap gap-1">
                            {chips.map(chip => (
                                <button
                                    key={chip.value}
                                    onClick={() => toggleChip(chip.value)}
                                    className={`px-2.5 py-1.5 rounded-lg text-[6px] font-black uppercase tracking-tighter transition-all border shrink-0 ${selectedChips.includes(chip.value) ? 'jewel-sapphire text-white border-transparent shadow-[0_0_15px_rgba(59,130,246,0.2)]' : 'bg-slate-900/40 border-white/5 text-slate-600 hover:text-slate-400'}`}
                                >
                                    {chip.label}
                                </button>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </div>

        {/* Narrative Flow Control */}
        <div className="space-y-1.5">
            <label className="text-[7px] font-black text-slate-600 uppercase tracking-widest ml-1">AI NARRATIVE FLOW</label>
            <div className="grid grid-cols-2 gap-2 p-1 bg-white/5 rounded-xl border border-white/5">
                <button onClick={() => setFlowControl('Punchy')} className={`py-2 rounded-lg text-[8px] font-black uppercase transition-all flex flex-col items-center gap-0.5 ${flowControl === 'Punchy' ? 'jewel-ruby text-white shadow-lg' : 'text-slate-700'}`}>
                    <span>PUNCHY & VIRAL</span>
                </button>
                <button onClick={() => setFlowControl('Detailed')} className={`py-2 rounded-lg text-[8px] font-black uppercase transition-all flex flex-col items-center gap-0.5 ${flowControl === 'Detailed' ? 'jewel-sapphire text-white shadow-lg' : 'text-slate-700'}`}>
                    <span>DEEP & DETAILED</span>
                </button>
            </div>
        </div>

        {/* Options Grid */}
        <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
                <label className="text-[7px] font-black text-slate-600 uppercase tracking-widest ml-1">VOICE TONE</label>
                <div className="flex p-1 bg-white/2 rounded-lg border border-white/5">
                    <button onClick={() => setVoice('MALE')} className={`flex-1 py-1.5 rounded-md text-[8px] font-black uppercase transition-all ${voice === 'MALE' ? 'jewel-sapphire text-white shadow-md' : 'text-slate-700'}`}>MALE</button>
                    <button onClick={() => setVoice('FEMALE')} className={`flex-1 py-1.5 rounded-md text-[8px] font-black uppercase transition-all ${voice === 'FEMALE' ? 'jewel-sapphire text-white shadow-md' : 'text-slate-700'}`}>FEMALE</button>
                </div>
            </div>
            <div className="space-y-1">
                <label className="text-[7px] font-black text-slate-600 uppercase tracking-widest ml-1">CONTENT TYPE</label>
                <div className="flex p-1 bg-white/2 rounded-lg border border-white/5">
                    <button onClick={() => setContentType('TEXT')} className={`flex-1 py-1.5 rounded-md text-[8px] font-black uppercase transition-all ${contentType === 'TEXT' ? 'bg-white/10 text-white shadow-md border border-white/10' : 'text-slate-700'}`}>TEXT</button>
                    <button onClick={() => setContentType('VIDEO SCRIPT')} className={`flex-1 py-1.5 rounded-md text-[8px] font-black uppercase transition-all ${contentType === 'VIDEO SCRIPT' ? 'jewel-ruby text-white shadow-md' : 'text-slate-700'}`}>SCRIPT</button>
                </div>
            </div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-1">
            <button onClick={() => setSeoViral(!seoViral)} className={`p-3 rounded-2xl border transition-all flex flex-col items-center justify-center gap-1 ${seoViral ? 'bg-amber-400/10 border-amber-400/30 shadow-[inset_0_0_15px_rgba(251,191,36,0.1)]' : 'bg-white/2 border-white/5'}`}>
                <p className="text-[7px] font-black text-slate-600 uppercase tracking-widest">VIRAL SEO</p>
                <p className={`text-[9px] font-black uppercase tracking-tight ${seoViral ? 'text-amber-400' : 'text-slate-800'}`}>{seoViral ? 'ON' : 'OFF'}</p>
            </button>
            <button onClick={() => setWithImage(!withImage)} className={`p-3 rounded-2xl border transition-all flex flex-col items-center justify-center gap-1 ${withImage ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-white/2 border-white/5'}`}>
                <p className="text-[7px] font-black text-slate-600 uppercase tracking-widest">IMAGE AI</p>
                <p className={`text-[9px] font-black uppercase tracking-tight ${withImage ? 'text-emerald-400' : 'text-slate-800'}`}>{withImage ? 'WITH IMG' : 'TEXT ONLY'}</p>
            </button>
        </div>

        {/* Action Button */}
        <div className="pt-2">
            <button
                disabled={loading || !topic}
                onClick={handleGenerate}
                className="w-full py-4 rounded-[24px] jewel-gold jewel-surface font-black text-[10px] uppercase tracking-[0.3em] shadow-2xl active:scale-95 transition-all flex items-center justify-center gap-3 disabled:opacity-20 disabled:grayscale"
            >
                {loading ? (
                    <><div className="w-3 h-3 border-2 border-black/20 border-t-black rounded-full animate-spin"></div> PROCESSING...</>
                ) : 'GENERATE CONTENT'}
            </button>
        </div>
      </div>

      {/* Result Display */}
      {(result || generatedImg) && (
        <div className="animate-in fade-in zoom-in-95 duration-500 space-y-4 max-w-2xl mx-auto">
            <div className="flex justify-between items-center px-4">
                <h3 className="text-[9px] font-black text-blue-400 uppercase tracking-[0.2em]">CONTENT OUTPUT</h3>
                <div className="flex gap-3">
                  <button onClick={() => navigator.clipboard.writeText(result)} className="text-[8px] font-black text-slate-500 hover:text-white uppercase tracking-widest transition-colors">COPY</button>
                  <button onClick={() => {setResult(''); setGeneratedImg(null);}} className="text-[8px] font-black text-rose-500 uppercase tracking-widest transition-colors">CLEAR</button>
                </div>
            </div>
            
            <div className="space-y-3">
                {generatedImg && (
                    <div className="animate-in zoom-in-95 duration-500 relative group rounded-[32px] overflow-hidden border-2 border-blue-500/20 shadow-2xl">
                        <img src={generatedImg} alt="AI Generated Illustration" className="w-full object-cover" />
                    </div>
                )}
                
                {result && (
                    <div className="p-6 bg-black/80 rounded-[36px] border border-blue-500/10 shadow-2xl relative group">
                        <p className="text-[12px] font-medium text-white whitespace-pre-wrap">{result}</p>
                    </div>
                )}
            </div>
        </div>
      )}
    </div>
  );
};

export default CreatorView;
