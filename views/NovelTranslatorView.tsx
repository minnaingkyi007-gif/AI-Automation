
import React, { useState, useEffect, useRef } from 'react';
import { translateText } from '../services/geminiService';

type InputMode = 'UPLOAD' | 'PASTE';
type NovelTone = 'WUXIA' | 'ROMANTIC' | 'CLASSIC' | 'MODERN' | 'FANTASY';

export const NovelTranslatorView: React.FC = () => {
  const [inputMode, setInputMode] = useState<InputMode>('UPLOAD');
  const [file, setFile] = useState<File | null>(null);
  const [fileBase64, setFileBase64] = useState<string | null>(null);
  const [novelText, setNovelText] = useState('');
  const [novelTitle, setNovelTitle] = useState('');
  const [targetLang, setTargetLang] = useState('BURMESE');
  const [novelTone, setNovelTone] = useState<NovelTone>('MODERN');
  const [loading, setLoading] = useState(false);
  const [translated, setTranslated] = useState('');
  const [startIndex, setStartIndex] = useState(0);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const selectedFile = e.target.files[0];
      setFile(selectedFile);
      const reader = new FileReader();
      reader.onload = (event) => {
        const result = event.target?.result as string;
        if (result) {
            setFileBase64(result.split(',')[1]);
        }
      };
      reader.readAsDataURL(selectedFile);
    }
  };

  const handleTranslate = async () => {
    if (inputMode === 'UPLOAD' && !fileBase64) return alert("Please upload a file.");
    if (inputMode === 'PASTE' && !novelText.trim()) return alert("Please paste text.");

    setLoading(true);
    try {
      const instruction = `Task: Translate novel to ${targetLang}. Title: ${novelTitle || 'Untitled'}. Tone: ${novelTone}. Continuous translation from offset ${startIndex}.`;
      // Fix: Updated translateText call to match new signature: (prompt, targetLang, customKey, fileData)
      const result = await translateText(
        instruction + (inputMode === 'PASTE' ? `\n\nCONTENT:\n${novelText.substring(startIndex, startIndex + 50000)}` : ""), 
        targetLang, 
        undefined, // customKey is not handled in this root view version
        inputMode === 'UPLOAD' ? { data: fileBase64!, mimeType: file?.type || 'application/pdf' } : undefined
      );
      if (result) {
        setTranslated(result);
        setStartIndex(prev => prev + (inputMode === 'PASTE' ? Math.min(50000, novelText.length - startIndex) : 50000));
      }
    } catch (e: any) {
      alert(`Error: ${e.message || "Translation failed."}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 pb-40 animate-in fade-in duration-500 max-w-3xl mx-auto px-2">
      <div className="gold-glass rounded-[40px] p-8 space-y-6 relative overflow-hidden">
        <div className="text-center space-y-1">
            <h2 className="text-xl font-black uppercase tracking-tighter text-white">NOVEL MASTER GOLD</h2>
            <p className="text-[8px] font-black text-amber-100/70 uppercase tracking-[0.4em]">PREMIUM ENGINE V9.0</p>
        </div>

        <div className="flex bg-white/5 p-1 rounded-xl max-w-sm mx-auto">
            <button onClick={() => setInputMode('UPLOAD')} className={`flex-1 py-2.5 rounded-lg text-[8px] font-black uppercase transition-all ${inputMode === 'UPLOAD' ? 'bg-white/10 text-white' : 'text-amber-200'}`}>UPLOAD FILE</button>
            <button onClick={() => setInputMode('PASTE')} className={`flex-1 py-2.5 rounded-lg text-[8px] font-black uppercase transition-all ${inputMode === 'PASTE' ? 'bg-white/10 text-white' : 'text-amber-200'}`}>PASTE TEXT</button>
        </div>

        {inputMode === 'UPLOAD' && !file ? (
          <div className="relative border-2 border-dashed border-amber-500/30 rounded-[32px] p-10 flex flex-col items-center justify-center bg-amber-500/5 hover:bg-amber-500/10 cursor-pointer">
            <input type="file" accept=".pdf,.epub,.txt" onChange={handleFileChange} className="absolute inset-0 opacity-0 cursor-pointer z-10" />
            <p className="text-[9px] font-black tracking-widest text-amber-300 uppercase">SELECT FILE (PDF/EPUB/TXT)</p>
          </div>
        ) : (
          <div className="space-y-5">
            {inputMode === 'PASTE' && (
                 <textarea value={novelText} onChange={e => setNovelText(e.target.value)} placeholder="Paste story text here..." className="w-full h-40 bg-black/30 border border-white/10 rounded-2xl p-4 text-[11px] text-white outline-none focus:border-amber-500/50 resize-none" />
            )}
            {inputMode === 'UPLOAD' && file && (
               <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-4 flex justify-between items-center text-white">
                  <p className="text-xs font-black truncate">{file.name}</p>
                  <button onClick={() => {setFile(null); setFileBase64(null);}} className="text-rose-400 font-bold">×</button>
               </div>
            )}
            <div className="grid grid-cols-2 gap-4">
                <select value={novelTone} onChange={e => setNovelTone(e.target.value as NovelTone)} className="bg-black/30 border border-white/10 rounded-xl p-3 text-[10px] font-black text-white uppercase outline-none">
                    {['MODERN', 'WUXIA', 'ROMANTIC', 'CLASSIC'].map(t => <option key={t} value={t}>{t}</option>)}
                </select>
                <select value={targetLang} onChange={e => setTargetLang(e.target.value)} className="bg-black/30 border border-white/10 rounded-xl p-3 text-[10px] font-black text-white uppercase outline-none">
                    <option value="BURMESE">BURMESE</option>
                    <option value="ENGLISH">ENGLISH</option>
                </select>
            </div>
            <button disabled={loading} onClick={handleTranslate} className="w-full py-4 rounded-2xl jewel-gold jewel-surface text-white font-black text-[11px] uppercase tracking-widest shadow-2xl active:scale-95">
                {loading ? 'PROCESSING...' : 'START TRANSLATION'}
            </button>
          </div>
        )}
      </div>

      {translated && (
        <div className="animate-in fade-in zoom-in-95 duration-500 space-y-3">
           <div className="p-8 bg-[#0f172a] rounded-[36px] border border-amber-500/10 shadow-3xl text-white">
              <p className="text-[13px] leading-[2.2] font-medium whitespace-pre-wrap">{translated}</p>
           </div>
           <button onClick={() => navigator.clipboard.writeText(translated)} className="w-full py-3 rounded-xl bg-white/5 text-[9px] font-black text-white uppercase tracking-widest border border-white/10">COPY ALL TEXT</button>
        </div>
      )}
    </div>
  );
};
