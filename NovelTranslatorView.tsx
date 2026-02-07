import React, { useState } from 'react';
import { translateText } from './geminiService';

export default function NovelTranslatorView() {
  const [text, setText] = useState('');
  const [res, setRes] = useState('');
  const [loading, setLoading] = useState(false);

  const handleTranslate = async () => {
    if (!text) return; setLoading(true);
    try {
      const result = await translateText(`Translate novel to Burmese, keep high-end literary style:\n\n${text}`, 'BURMESE');
      setRes(result || '');
    } catch { alert("Error"); } finally { setLoading(false); }
  };

  return (
    <div className="space-y-6 pb-40 max-w-2xl mx-auto">
      <div className="gold-glass rounded-[40px] p-8 space-y-6 border border-amber-500/20 shadow-2xl">
        <h2 className="text-xl font-black text-white text-center">NOVEL MASTER GOLD</h2>
        <textarea value={text} onChange={e => setText(e.target.value)} placeholder="Paste text..." className="w-full h-40 bg-black/30 rounded-2xl p-4 text-white outline-none" />
        <button disabled={loading} onClick={handleTranslate} className="w-full py-4 rounded-2xl jewel-gold text-white font-black uppercase">{loading ? '...' : 'TRANSLATE NOVEL'}</button>
      </div>
      {res && <div className="p-8 bg-[#0f172a] rounded-[36px] text-white whitespace-pre-wrap leading-loose">{res}</div>}
    </div>
  );
}