
import React, { useState } from 'react';

const DownloaderView: React.FC = () => {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);

  const handleDownload = () => {
    if (!url) return;
    setLoading(true);
    setTimeout(() => {
      alert("Downloader logic would trigger here. Currently a UI placeholder.");
      setLoading(false);
    }, 1500);
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500 pb-20">
      <div className="neon-glass rounded-[32px] p-6 space-y-4 border border-white/5 shadow-2xl">
        <div className="space-y-1">
          <h2 className="text-xl font-black uppercase tracking-tighter jewel-sapphire jewel-surface inline-block px-3 py-1 rounded-lg text-white">Downloader</h2>
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">HD Video Downloader</p>
        </div>
        <div className="bg-blue-500/5 border border-blue-500/10 p-4 rounded-2xl text-[10px] text-blue-400 font-bold uppercase tracking-widest leading-relaxed">
          TikTok, Facebook, and Instagram supported. <br/>Enter URL below to start.
        </div>
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Paste video URL here..."
          className="w-full bg-slate-900/50 border border-white/5 rounded-2xl p-4 text-xs font-bold text-white focus:ring-1 focus:ring-blue-500 outline-none placeholder:text-slate-600"
        />
        <button 
          onClick={handleDownload}
          disabled={loading || !url}
          className="w-full py-4 rounded-[20px] jewel-sapphire jewel-surface font-black text-xs uppercase tracking-widest transition-all active:scale-95 disabled:opacity-50 text-white"
        >
          {loading ? 'Connecting...' : 'Download Video'}
        </button>
      </div>
    </div>
  );
};

export default DownloaderView;
