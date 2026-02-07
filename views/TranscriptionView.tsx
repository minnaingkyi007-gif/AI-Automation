
import React, { useState } from 'react';
import { transcribeAudio } from './geminiService';

const LANGUAGES = ["BURMESE", "ENGLISH", "JAPANESE", "KOREAN", "THAI"];

const TranscriptionView: React.FC = () => {
  const [file, setFile] = useState<File | null>(null);
  const [transcript, setTranscript] = useState('');
  const [loading, setLoading] = useState(false);
  const [targetLang, setTargetLang] = useState('BURMESE');

  const toBase64 = (file: File): Promise<string> => 
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
          const res = reader.result as string;
          if (res) resolve(res.split(',')[1]);
          else reject(new Error("File read returned null"));
      };
      reader.onerror = error => reject(error);
    });

  const handleTranscribe = async () => {
    if (!file) return;
    setLoading(true);
    try {
      const base64 = await toBase64(file);
      const result = await transcribeAudio(base64, file.type, targetLang);
      setTranscript(result || 'No transcript available.');
    } catch (error) {
      alert('Error during transcription. Ensure the file is not too large.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-2 duration-500 pb-24 px-1">
      <div className="neon-glass rounded-[32px] p-6 space-y-5 border border-white/10">
        <h2 className="text-lg font-black uppercase tracking-tighter text-white">TRANSCRIBE MEDIA</h2>
        
        {!file && !transcript ? (
          <div className="relative group border-2 border-dashed border-blue-500/20 rounded-[24px] p-12 flex flex-col items-center justify-center bg-blue-500/2 hover:bg-blue-500/5 transition-all">
            <input type="file" accept="audio/*,video/*" onChange={(e) => setFile(e.target.files?.[0] || null)} className="absolute inset-0 opacity-0 cursor-pointer z-10" />
            <div className="w-12 h-12 rounded-2xl bg-white text-blue-600 flex items-center justify-center mb-4">
                 <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><circle cx="12" cy="12" r="10"/><path d="m8 12 4 4 4-4"/><path d="M12 8v8"/></svg>
            </div>
            <p className="text-[10px] font-black tracking-widest text-blue-200 uppercase">SELECT VIDEO OR AUDIO</p>
          </div>
        ) : file && !transcript ? (
          <div className="space-y-6 animate-in zoom-in-95">
            <div className="bg-blue-500/5 border border-blue-500/20 rounded-xl p-4 text-center">
                <p className="text-xs font-black text-white truncate uppercase">{file.name}</p>
            </div>
            <div className="flex justify-between items-center">
                <label className="text-[9px] font-black text-slate-500 uppercase tracking-widest">OUTPUT LANGUAGE</label>
                <select value={targetLang} onChange={(e) => setTargetLang(e.target.value)} className="bg-[#0f172a] border border-white/10 rounded-xl px-3 py-1.5 text-[9px] font-black text-white outline-none">
                  {LANGUAGES.map(l => <option key={l} value={l}>{l}</option>)}
                </select>
            </div>
            <button onClick={handleTranscribe} disabled={loading} className="w-full py-4 rounded-[24px] jewel-sapphire text-white font-black text-[10px] uppercase tracking-widest shadow-xl active:scale-95 transition-all">
                {loading ? 'PROCESSING...' : 'START TRANSCRIBE'}
            </button>
            <button onClick={() => setFile(null)} className="w-full py-2 text-[9px] font-black text-slate-600 hover:text-white uppercase transition-colors">Cancel</button>
          </div>
        ) : (
          <div className="space-y-4 animate-in fade-in">
            <div className="flex justify-between items-center">
              <p className="text-[9px] font-black text-slate-500 uppercase tracking-widest">RESULT ({targetLang})</p>
              <button onClick={() => setTranscript('')} className="text-[9px] font-black text-rose-400 uppercase">Done</button>
            </div>
            <div className="p-6 bg-black/60 rounded-[32px] border border-blue-500/10 max-h-[400px] overflow-y-auto">
              <p className="text-sm font-medium leading-relaxed text-white whitespace-pre-wrap">{transcript}</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default TranscriptionView;
