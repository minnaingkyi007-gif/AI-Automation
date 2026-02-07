import React, { useState, useEffect } from 'react';
import { ViewType, User } from './types';
import HomeView from './HomeView';
import PlansView from './PlansView';
import StoryView from './StoryView';
import ThumbnailView from './ThumbnailView';
import TranslateView from './TranslateView';
import VoiceView from './VoiceView';
import TranscriptionView from './TranscriptionView';
import SubGenView from './SubGenView';
import SrtTranslatorView from './SrtTranslatorView';
// Fix: Changed to default import because NovelTranslatorView is exported as 'default'
import NovelTranslatorView from './NovelTranslatorView';
import CreatorView from './CreatorView';
import DownloaderView from './DownloaderView';
import VideoRecapView from './VideoRecapView';
import HowToUseView from './HowToUseView';
import AboutUsView from './AboutUsView';
import TermsOfServiceView from './TermsOfServiceView';
import PrivacyPolicyView from './PrivacyPolicyView';
import AdminDashboardView from './AdminDashboardView';
import LoginView from './LoginView';
import Header from './Header';
import { db } from './supabaseService';

const AUTH_KEY = 'tm_auth_session';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const saved = localStorage.getItem(AUTH_KEY);
      return saved ? JSON.parse(saved) : null;
    } catch (e) {
      console.error("Auth Session Parse Error", e);
      return null;
    }
  });
  const [currentView, setCurrentView] = useState<ViewType>(ViewType.HOME);
  const [showContact, setShowContact] = useState(false);
  
  useEffect(() => {
    const runMigrationAndInit = async () => {
      const oldKeys = ['id_report_v5_final_settings', 'id_report_v6_final_settings', 'id_report_v7_final_settings'];
      let migratedUsers: User[] = [];
      let hasMigration = false;

      for (const key of oldKeys) {
        const raw = localStorage.getItem(key);
        if (raw) {
          try {
            const parsed = JSON.parse(raw);
            const users = parsed.users || (Array.isArray(parsed) ? parsed : []);
            if (users.length > 0) {
              migratedUsers = [...migratedUsers, ...users];
              hasMigration = true;
            }
            localStorage.removeItem(key);
          } catch (e) {
            console.error("Migration error", e);
          }
        }
      }

      if (hasMigration && migratedUsers.length > 0) {
          const currentV8 = db.getLocalUsers();
          const merged = [...currentV8];
          migratedUsers.forEach(oldU => {
              if (!merged.find(m => m.id === oldU.id)) merged.push(oldU);
          });
          db.saveMigratedUsers(merged);
          Promise.all(migratedUsers.map(u => db.upsertUser(u))).catch(console.error);
      }
      
      if (currentUser) {
        try {
            const freshUser = await db.getUserById(currentUser.id);
            if (freshUser) {
              if (freshUser.isBlocked) handleLogout();
              else {
                setCurrentUser(freshUser);
                localStorage.setItem(AUTH_KEY, JSON.stringify(freshUser));
              }
            }
        } catch (e) { console.warn("User sync skipped"); }
      }
    };
    runMigrationAndInit();
  }, []);

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem(AUTH_KEY);
    window.location.hash = ViewType.LOGIN;
  };

  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    localStorage.setItem(AUTH_KEY, JSON.stringify(user));
    window.location.hash = ViewType.HOME;
  };

  useEffect(() => {
    const handleHashChange = () => {
      const hash = window.location.hash.replace('#', '') as ViewType;
      const validViews = Object.values(ViewType);
      
      if (validViews.includes(hash)) {
        const publicViews = [ViewType.LOGIN, ViewType.HOME, ViewType.ABOUT_US, ViewType.HOW_TO_USE, ViewType.PLANS, ViewType.PRIVACY_POLICY, ViewType.TERMS_OF_SERVICE];
        if (!currentUser && !publicViews.includes(hash)) {
           setCurrentView(ViewType.LOGIN);
           return;
        }
        setCurrentView(hash);
      } else {
        setCurrentView(ViewType.HOME);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    window.addEventListener('hashchange', handleHashChange);
    handleHashChange();
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [currentUser]);

  const navigate = (view: ViewType) => {
    window.location.hash = view;
  };

  const renderView = () => {
    switch (currentView) {
      case ViewType.HOME: return <HomeView onNavigate={navigate} />;
      case ViewType.PLANS: return <PlansView />;
      case ViewType.STORY: return <StoryView />;
      case ViewType.THUMBNAIL: return <ThumbnailView onNavigate={navigate} />;
      case ViewType.TRANSLATE: return <TranslateView />;
      case ViewType.AI_VOICE: return <VoiceView />;
      case ViewType.TRANSCRIPTION: return <TranscriptionView />;
      case ViewType.SUB_GEN: return <SubGenView />;
      case ViewType.SRT_SUB: return <SrtTranslatorView />;
      case ViewType.NOVEL_TRANS: return <NovelTranslatorView />;
      case ViewType.CREATOR: return <CreatorView />;
      case ViewType.DOWNLOADER: return <DownloaderView />;
      case ViewType.VIDEO_RECAP: return <VideoRecapView />;
      case ViewType.HOW_TO_USE: return <HowToUseView onNavigate={navigate} />;
      case ViewType.ABOUT_US: return <AboutUsView />;
      case ViewType.TERMS_OF_SERVICE: return <TermsOfServiceView />;
      case ViewType.PRIVACY_POLICY: return <PrivacyPolicyView />;
      case ViewType.ADMIN: return <AdminDashboardView />;
      case ViewType.LOGIN: return <LoginView onLogin={handleLoginSuccess} onAdminSetup={handleLoginSuccess} />;
      default: return <HomeView onNavigate={navigate} />;
    }
  };

  return (
    <div className="min-h-screen text-white selection:bg-blue-500/30 isolate">
      <div className="fixed top-0 inset-x-0 h-16 z-[1000] pointer-events-none">
        <Header 
          currentView={currentView} 
          onNavigate={navigate} 
          user={currentUser} 
          onLogout={handleLogout} 
        />
      </div>
      
      <main className="max-w-4xl mx-auto px-4 pt-20 pb-40 relative z-10 pointer-events-auto">
        {renderView()}
      </main>

      <div className="fixed bottom-0 inset-x-0 h-28 z-[1000] pointer-events-none flex items-center justify-center p-6">
        <nav className="h-16 w-full max-w-md platinum-glass rounded-2xl flex items-center justify-around px-4 shadow-2xl pointer-events-auto">
          <button onClick={() => navigate(ViewType.HOME)} className={`flex-col items-center gap-1 transition-all ${currentView === ViewType.HOME ? 'text-blue-400 scale-110' : 'text-slate-400'}`}>
            <span className="text-xl">🏠</span>
            <span className="text-[8px] font-black uppercase">Home</span>
          </button>
          <button onClick={() => navigate(ViewType.PLANS)} className={`flex-col items-center gap-1 transition-all ${currentView === ViewType.PLANS ? 'text-amber-400 scale-110' : 'text-slate-400'}`}>
            <span className="text-xl">💎</span>
            <span className="text-[8px] font-black uppercase">Plans</span>
          </button>
          <button onClick={() => {
            if (!currentUser) navigate(ViewType.LOGIN);
            else if (currentUser.role === 'ADMIN') navigate(ViewType.ADMIN);
            else navigate(ViewType.LOGIN);
          }} className={`flex-col items-center gap-1 transition-all ${currentView === ViewType.ADMIN || currentView === ViewType.LOGIN ? 'text-blue-400 scale-110' : 'text-slate-400'}`}>
            <span className="text-xl">⚙️</span>
            <span className="text-[8px] font-black uppercase">Account</span>
          </button>
        </nav>
      </div>

      <footer className="max-w-4xl mx-auto px-4 py-8 border-t border-white/5 text-center space-y-4">
        <div className="flex flex-wrap justify-center gap-4">
          <button onClick={() => navigate(ViewType.PRIVACY_POLICY)} className="text-[10px] font-black uppercase text-slate-500 hover:text-white">PRIVACY</button>
          <button onClick={() => navigate(ViewType.TERMS_OF_SERVICE)} className="text-[10px] font-black uppercase text-slate-500 hover:text-white">TERMS</button>
          <button onClick={() => navigate(ViewType.ABOUT_US)} className="text-[10px] font-black uppercase text-slate-500 hover:text-white">ABOUT</button>
          <button onClick={() => setShowContact(true)} className="text-[10px] font-black uppercase text-blue-500/50 hover:text-blue-400">CONTACT</button>
        </div>
      </footer>

      {showContact && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center p-6 bg-black/95 backdrop-blur-3xl" onClick={() => setShowContact(false)}>
          <div className="bg-[#0d1117] border border-white/10 rounded-[40px] w-full max-sm:max-w-sm p-10 relative shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setShowContact(false)} className="absolute top-8 right-8 w-12 h-12 rounded-full bg-white/10 flex items-center justify-center text-slate-200 text-3xl font-light">×</button>
            <div className="space-y-8 text-center">
              <h3 className="text-2xl font-black text-white uppercase tracking-tighter">Support</h3>
              <div className="grid grid-cols-1 gap-4">
                <a href="https://www.facebook.com/NAYWIN2027" target="_blank" className="p-4 rounded-2xl bg-white/5 border border-white/5 flex items-center gap-4 hover:bg-blue-600 transition-all pointer-events-auto">
                  <div className="w-10 h-10 rounded-xl bg-blue-700 flex items-center justify-center font-black text-white">F</div>
                  <span className="text-[10px] font-black uppercase tracking-widest">FACEBOOK</span>
                </a>
                <a href="https://m.me/NAYWIN2027" target="_blank" className="p-4 rounded-2xl bg-white/5 border border-white/5 flex items-center gap-4 hover:bg-blue-500 transition-all pointer-events-auto">
                  <div className="w-10 h-10 rounded-xl bg-blue-500 flex items-center justify-center font-black text-white">M</div>
                  <span className="text-[10px] font-black uppercase tracking-widest">MESSENGER</span>
                </a>
                <a href="viber://chat?number=+959967793288" className="p-4 rounded-2xl bg-white/5 border border-white/5 flex items-center gap-4 hover:bg-purple-600 transition-all pointer-events-auto">
                  <div className="w-10 h-10 rounded-xl bg-purple-600 flex items-center justify-center font-black text-white">V</div>
                  <span className="text-[10px] font-black uppercase tracking-widest">VIBER</span>
                </a>
                <a href="https://t.me/naywin2027" target="_blank" className="p-4 rounded-2xl bg-white/5 border border-white/5 flex items-center gap-4 hover:bg-sky-600 transition-all pointer-events-auto">
                  <div className="w-10 h-10 rounded-xl bg-sky-500 flex items-center justify-center font-black text-white">T</div>
                  <span className="text-[10px] font-black uppercase tracking-widest">TELEGRAM</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;