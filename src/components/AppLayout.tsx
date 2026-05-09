import { memo } from "react";
import Sidebar from "@/components/Sidebar";
import Footer from "@/components/Footer";
import ScrollToTop from "@/components/ScrollToTop";
import MurshidAssistant from "@/components/MurshidAssistant";
import StaticBackground from "@/components/StaticBackground";
import TopHeader from "@/components/TopHeader";
import FloatingActionMenu from "@/components/FloatingActionMenu";
import PopupAd from "@/components/PopupAd";
import { usePreferences } from "@/contexts/PreferencesContext";
import { useState } from "react";

interface AppLayoutProps {
  children: React.ReactNode;
}

const AppLayout = memo(({ children }: AppLayoutProps) => {
  const { dir } = usePreferences();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const isDemoMode = import.meta.env.VITE_USE_LIVE_SUPABASE !== 'true';

  return (
    <div className="min-h-[100dvh] selection:bg-accent/30 flex flex-col relative" dir={dir}>
      <StaticBackground />
      {isDemoMode && (
        <div className="fixed top-0 left-0 right-0 z-[9999] pointer-events-none">
          <div className="bg-accent/80 backdrop-blur-md text-white text-[10px] md:text-xs font-black py-1.5 text-center shadow-xl border-b border-white/20 uppercase tracking-[0.2em]">
            Experimental Mode — Presentation Only — Database Offline
          </div>
        </div>
      )}
      <TopHeader isMenuOpen={isMenuOpen} onMenuToggle={() => setIsMenuOpen(!isMenuOpen)} />
      <Sidebar isOpen={isMenuOpen} onOpenChange={setIsMenuOpen} />
      <main className="flex-1 w-full relative z-10">
        {children}
      </main>
      <Footer />
      <ScrollToTop />
      <MurshidAssistant />
      <FloatingActionMenu />
      <PopupAd />
    </div>
  );
});

AppLayout.displayName = "AppLayout";

export default AppLayout;
