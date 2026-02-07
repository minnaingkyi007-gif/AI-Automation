import React, { useState } from 'react';
import { generateStory } from './geminiService';

export default function StoryView() {
  const [title, setTitle] = useState('');
  const [language, setLanguage] = useState('BURMESE');
  const [segments, setSegments] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    if (!title) return; setLoading(true);
    const context = segments.length > 0 ? segments[segments.length-1].slice(-1000) : "Start";
    try {
      const res = await generateStory(`Title: ${title}. Language: ${language}. Context: ${context}. Write next chapter.`);
      if (res) setSegments(prev => [...prev, res]);
    } catch { alert("Error"); } finally { setLoading(false); }
  };

  return (
    <div className="space-y-5 pb-32 max-w-2xl mx-auto">
      <div className="neon-glass rounded-[36px] p-8 space-y-6 border border-white/10 shadow-2xl">
        <h2 className="text-xl font-black text-white text-center uppercase tracking-tighter">MASTER NOVELIST</h2>
        <input type="text" value={title} onChange={e => setTitle(e.target.value)} placeholder="Title..." className="w-full bg-black/40 border border-white/10 rounded-2xl p-4 text-white outline-none" />
        <button disabled={loading || !title} onClick={handleGenerate} className="w-full py-4 rounded-2xl jewel-sapphire text-white font-black text-[10px] uppercase">{loading ? 'WRITING...' : 'GENERATE CHAPTER'}</button>
        {segments.map((seg, i) => (
          <div key={i} className="p-6 bg-black/40 rounded-3xl border border-white/5 text-[14px] leading-relaxed text-slate-200 whitespace-pre-wrap">{seg}</div>
        ))}
      </div>
    </div>
  );
}