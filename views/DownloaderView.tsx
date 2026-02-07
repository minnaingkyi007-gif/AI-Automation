
import React, { useState } from 'react';

interface VideoInfo {
  title: string;
  cover: string;
  author: string;
  source: 'TikTok' | 'YouTube' | 'Facebook' | 'Instagram' | 'Universal';
  downloadUrl: string;
  hdUrl?: string;
  musicUrl?: string;
}

const DownloaderView: React.FC = () => {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [videoData, setVideoData] = useState<VideoInfo | null>(null);
  const [error, setError] = useState('');

  const handleExtract = async () => {
    if (!url) return;
    setLoading(true);
    setError('');
    setVideoData(null);

    try {
      const cleanUrl = url.trim();
      
      // Check Platform
      const isTikTok = cleanUrl.includes('tiktok.com');
      const isYouTube = cleanUrl.includes('youtube.com') || cleanUrl.includes('youtu.be');
      const isFB = cleanUrl.includes('facebook.com') || cleanUrl.includes('fb.watch');
      const isIG = cleanUrl.includes('instagram.com');

      if (isTikTok) {
        // Logic for TikTok (Keep original working API)
        const response = await fetch(`https://api.tikwm.com/api/?url=${encodeURIComponent(cleanUrl)}`);
        const data = await response.json();
        if (data.code === 0) {
          setVideoData({
            title: data.data.title || "TikTok Video",
            cover: data.data.cover,
            author: data.data.author.nickname,
            source: 'TikTok',
            downloadUrl: `https://api.tikwm.com${data.data.play}`,
            musicUrl: `https://api.tikwm.com${data.data.music}`,
            hdUrl: data.data.hdplay ? `https://api.tikwm.com${data.data.hdplay}` : undefined
          });
          return;
        }
      } 
      
      // Logic for YouTube / FB / IG using a Multi-platform Wrapper
      // Using a known high-compatibility public tool endpoint
      const res = await fetch(`https://api.vkrdownloader.com/server?v=${encodeURIComponent(cleanUrl)}`);
      const data = await res.json();

      if (data && data.data) {
          const item = data.data;
          setVideoData({
              title: item.title || "Social Media Video",
              cover: item.thumbnail || "https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?w=400&h=225&fit=crop",
              author: item.source || "Creator",
              source: isYouTube ? 'YouTube' : isFB ? 'Facebook' : isIG ? 'Instagram' : 'Universal',
              downloadUrl: item.url || (item.downloads && item.downloads[0]?.url),
              hdUrl: item.downloads?.find((d: any) => d.quality === '1080p' || d.quality === '720p')?.url
          });
      } else {
          throw new Error("ဗီဒီယိုဒေတာ ဆွဲယူ၍မရပါ။ လင့်ခ်မှန်ကန်ကြောင်း ပြန်စစ်ပေးပါ။");
      }

    } catch (err: any) {
      console.error(err);
      setError(err.message || "Extraction Failed. Please try a different link.");
    } finally {
      setLoading(false);
    }
  };

  const downloadFile = (fileUrl: string, fileName: string) => {
    // For social media downloads, standard browser handling is often best to avoid CORS issues
    // We attempt to open in a way that triggers native download
    const link = document.createElement('a');
    link.href = fileUrl;
    link.target = "_blank";
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500 pb-40 max-w-lg mx-auto px-1">
      {/* Search/URL Card */}
      <div className="neon-glass rounded-[32px] p-6 space-y-5 border border-white/10 shadow-2xl relative overflow-hidden">
        <div className="flex justify-between items-center">
            <div className="space-y-0.5">
              <h2 className="text-xl font-black uppercase tracking-tighter text-white">HD <span className="text-blue-500">DOWNLOADER</span></h2>
              <p className="text-[9px] font-black text-slate-500 uppercase tracking-[0.3em]">MULTI-PLATFORM ENGINE</p>
            </div>
            <div className={`w-2 h-2 rounded-full ${loading ? 'bg-amber-500 animate-pulse' : 'bg-emerald-500 shadow-[0_0_8px_#10b981]'}`}></div>
        </div>

        <div className="bg-blue-600/5 border border-blue-600/10 p-4 rounded-2xl">
           <div className="flex gap-2 mb-2">
              {['YouTube', 'FB', 'IG', 'TikTok'].map(p => (
                <span key={p} className="px-2 py-0.5 rounded-md bg-white/5 border border-white/5 text-[7px] font-black text-blue-400 uppercase">{p}</span>
              ))}
           </div>
           <p className="text-[10px] text-blue-300 font-bold uppercase tracking-widest leading-relaxed">
             YouTube, Facebook, Instagram သို့မဟုတ် TikTok လင့်ခ်များကို အောက်တွင် ထည့်သွင်းပါ။
           </p>
        </div>

        <div className="space-y-3">
            <div className="relative group">
                <input
                  type="text"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="Paste video URL here..."
                  className="w-full bg-black/40 border border-white/5 rounded-2xl p-5 text-sm font-bold text-white focus:ring-1 focus:ring-blue-500 outline-none transition-all placeholder:text-slate-700 shadow-inner"
                />
                {url && (
                    <button onClick={() => setUrl('')} className="absolute right-4 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/5 hover:bg-white/10 rounded-full flex items-center justify-center text-slate-400 transition-colors">×</button>
                )}
            </div>
            
            <button 
              onClick={handleExtract}
              disabled={loading || !url}
              className="w-full py-4 rounded-[24px] jewel-sapphire jewel-surface font-black text-xs uppercase tracking-[0.2em] shadow-xl active:scale-95 disabled:opacity-30 disabled:grayscale transition-all text-white border border-white/10"
            >
              {loading ? (
                <div className="flex items-center justify-center gap-3">
                    <div className="w-4 h-4 border-2 border-white/20 border-t-white rounded-full animate-spin"></div>
                    <span>EXTRACTING DATA...</span>
                </div>
              ) : 'CHECK & EXTRACT VIDEO'}
            </button>
        </div>

        {error && (
            <div className="bg-rose-500/10 border border-rose-500/20 p-3 rounded-xl animate-in zoom-in-95">
                <p className="text-[10px] font-bold text-rose-400 text-center uppercase tracking-tight">{error}</p>
            </div>
        )}
      </div>

      {/* Result Card */}
      {videoData && (
        <div className="animate-in fade-in zoom-in-95 duration-500 space-y-4">
            <div className="neon-glass rounded-[32px] overflow-hidden border border-white/10 shadow-3xl">
                <div className="relative aspect-video bg-black flex items-center justify-center">
                    <img src={videoData.cover} className="w-full h-full object-cover opacity-60 blur-sm absolute inset-0" alt="" />
                    <div className="relative z-10 p-4 flex flex-col items-center text-center gap-3">
                        <div className="w-20 h-20 rounded-2xl overflow-hidden border-2 border-white/20 shadow-2xl bg-slate-900">
                             <img src={videoData.cover} className="w-full h-full object-cover" alt="Preview" />
                        </div>
                        <div className="space-y-1">
                            <p className="text-[11px] font-black text-white line-clamp-2 leading-relaxed px-4">{videoData.title}</p>
                            <p className="text-[9px] font-bold text-blue-400 uppercase tracking-widest">{videoData.source} • @{videoData.author}</p>
                        </div>
                    </div>
                </div>

                <div className="p-6 grid grid-cols-1 gap-3 bg-[#010409]/80 backdrop-blur-xl">
                    <button 
                        onClick={() => downloadFile(videoData.downloadUrl, `Video_${Date.now()}.mp4`)}
                        className="w-full py-4 rounded-2xl jewel-sapphire jewel-surface text-white font-black text-[10px] uppercase tracking-widest shadow-lg active:scale-95 flex items-center justify-center gap-2"
                    >
                        <span>📥</span> DOWNLOAD VIDEO (NORMAL)
                    </button>
                    
                    {videoData.hdUrl && (
                         <button 
                            onClick={() => downloadFile(videoData.hdUrl!, `Video_HD_${Date.now()}.mp4`)}
                            className="w-full py-4 rounded-2xl bg-emerald-600/10 border border-emerald-500/20 text-emerald-400 font-black text-[10px] uppercase tracking-widest hover:bg-emerald-600/20 active:scale-95 transition-all flex items-center justify-center gap-2"
                        >
                            <span>✨</span> DOWNLOAD HD QUALITY
                        </button>
                    )}

                    {videoData.musicUrl && (
                        <button 
                            onClick={() => downloadFile(videoData.musicUrl!, `Audio_${Date.now()}.mp3`)}
                            className="w-full py-4 rounded-2xl bg-white/5 border border-white/10 text-white font-black text-[10px] uppercase tracking-widest hover:bg-white/10 active:scale-95 transition-all flex items-center justify-center gap-2"
                        >
                            <span>🎵</span> DOWNLOAD MP3 AUDIO
                        </button>
                    )}
                </div>
            </div>
            
            <p className="text-center text-[8px] font-black text-slate-600 uppercase tracking-[0.4em]">SYSTEM SECURED BY MASTER AI</p>
        </div>
      )}
    </div>
  );
};

export default DownloaderView;
