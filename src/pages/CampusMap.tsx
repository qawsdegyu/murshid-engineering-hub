import { useState, useMemo, useEffect, useRef, forwardRef } from "react";
import { motion, AnimatePresence, useScroll, useSpring } from "framer-motion";
import {
  MapPin, Navigation, Building2, ExternalLink, Search, X,
  CheckCircle2, ChevronDown, ChevronUp, Layers, User2, FlaskConical, DoorOpen, Plus,
  Edit2, Trash2, BookOpen, Microscope, Home, ArrowRight, ArrowLeft, MoreHorizontal
} from "lucide-react";
import { usePreferences } from "@/contexts/PreferencesContext";
import { useAuth } from "@/contexts/AuthContext";
import PageHeader from "@/components/PageHeader";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { type Building, type BuildingFloor, type BuildingWing, type BuildingItem } from "@/data/buildings";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export default function CampusMap() {
  const { lang, dir } = usePreferences();
  const { user } = useAuth();
  const navigate = useNavigate();
  const ar = lang === "ar";
  const [searchQuery, setSearchQuery] = useState("");
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedBuildingId, setSelectedBuildingId] = useState<number | null>(null);
  const [activeFloorIdx, setActiveFloorIdx] = useState(0);
  const [selectedItem, setSelectedItem] = useState<BuildingItem | null>(null);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  // Allowed admin emails
  const ALLOWED_EMAILS = [
    "mocvskhfssr@gmail.com",
    "mohammedsaqer151@gmail.com"
  ];
  const isAdmin = user && user.email && ALLOWED_EMAILS.includes(user.email.toLowerCase());

  useEffect(() => {
    async function fetchBuildings() {
      try {
        setIsLoading(true);
        const { data, error } = await supabase
          .from("buildings")
          .select("*")
          .order("id", { ascending: true });

        if (error) throw error;

        if (!data || data.length === 0) {
          const { buildings: localBuildings } = await import("@/data/buildings");
          setBuildings(localBuildings);
        } else {
          const mapped = data.map(b => ({
            ...b,
            nameAr: b.name_ar || b.nameAr,
            nameEn: b.name_en || b.nameEn,
            descAr: b.desc_ar || b.descAr,
            descEn: b.desc_en || b.descEn,
            imageUrl: b.image_url || b.imageUrl,
            mapUrl: b.map_url || b.mapUrl,
            tagEn: b.tag_en || b.tagEn
          }));
          setBuildings(mapped);
        }
      } catch (err: any) {
        console.error("Fetch Error:", err.message);
        try {
          const { buildings: localBuildings } = await import("@/data/buildings");
          setBuildings(localBuildings);
        } catch (localErr) {
          console.error("Local fallback failed:", localErr);
        }
      } finally {
        setIsLoading(false);
      }
    }
    fetchBuildings();
  }, []);

  const filteredBuildings = useMemo(() => {
    if (!searchQuery.trim()) return buildings;
    const query = searchQuery.toLowerCase();
    return buildings.filter(b =>
      b.nameAr.toLowerCase().includes(query) ||
      b.nameEn.toLowerCase().includes(query) ||
      b.descAr.toLowerCase().includes(query) ||
      b.descEn.toLowerCase().includes(query) ||
      b.tags.some(t => t.toLowerCase().includes(query)) ||
      b.id.toString() === query ||
      // Search in floors/rooms
      b.floors.some(f =>
        (f.wings || f.sections || []).some((s: any) =>
          (s.items || []).some((item: any) =>
            item.nameAr.toLowerCase().includes(query) ||
            item.nameEn.toLowerCase().includes(query)
          )
        )
      )
    );
  }, [searchQuery, buildings]);

  const selectedBuilding = buildings.find(b => b.id === selectedBuildingId);

  // Reset floor when building changes
  useEffect(() => {
    setActiveFloorIdx(0);
  }, [selectedBuildingId]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-black">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full"
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground font-['Tajawal'] selection:bg-primary/30" dir={dir}>
      {/* Desktop Experience */}
      <div className="hidden lg:flex h-screen pt-20 overflow-hidden">
        {/* Left Section (40%): Directory with Accordion */}
        <div className="w-[40%] border-e border-primary/10 flex flex-col bg-card/80 backdrop-blur-3xl relative z-10">
          <div className="p-8 space-y-6">
            <PageHeader
              title={ar ? "دليل المباني والقاعات" : "Building & Hall Guide"}
              subtitle={ar ? "تصفح ذكي وشامل للمرافق" : "Smart comprehensive facility directory"}
              icon={<Building2 className="w-6 h-6 text-primary text-glow-primary" />}
            />
            <div className="relative group">
              <Search className="absolute ltr:left-4 rtl:right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground transition-colors group-focus-within:text-primary" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={ar ? "ابحث عن قاعة أو مبنى..." : "Search room or building..."}
                className="w-full ltr:pl-11 rtl:pr-11 py-4 bg-white/5 border border-white/10 rounded-2xl outline-none focus:border-primary/50 transition-all text-sm font-bold placeholder:text-white/20 shadow-[inset_0_0_20px_rgba(var(--primary),0.02)]"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto custom-scrollbar px-6 pb-20">
            <AnimatePresence mode="wait">
              {!selectedBuildingId ? (
                <motion.div
                  key="list"
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="grid grid-cols-1 gap-3"
                >
                  <div className="px-2 mb-2 flex items-center justify-between">
                    <span className="text-[10px] uppercase tracking-[0.2em] text-white/40 font-black">
                      {ar ? "قائمة المباني" : "Buildings List"}
                    </span>
                    <div className="h-[1px] flex-1 mx-4 bg-[#00e5ff]/10" />
                  </div>
                  {filteredBuildings.map((b) => (
                    <BuildingTabItem
                      key={b.id}
                      building={b}
                      ar={ar}
                      onClick={() => setSelectedBuildingId(b.id)}
                    />
                  ))}
                </motion.div>
              ) : (
                <motion.div
                  key="details"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  className="space-y-6"
                >
                  <div className="flex items-center justify-between mb-8">
                    <button
                      onClick={() => { setSelectedBuildingId(null); setSelectedItem(null); }}
                      className="flex items-center gap-2 text-[#ff2d86] hover:text-[#ff2d86]/80 transition-colors font-black text-sm group"
                    >
                      {ar ? <ArrowRight className="w-4 h-4 group-hover:translate-x-1" /> : <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1" />}
                      {ar ? "العودة للمباني" : "Back to buildings"}
                    </button>
                    <button
                      onClick={() => { setSelectedBuildingId(null); setSelectedItem(null); }}
                      className="w-10 h-10 flex items-center justify-center bg-white/5 hover:bg-[#ff2d86]/10 rounded-xl transition-all border border-white/5 hover:border-[#ff2d86]/20"
                    >
                      <X className="w-5 h-5 text-white/40" />
                    </button>
                  </div>

                  <div className="space-y-3 mb-10">
                    <h2 className="text-[clamp(1.5rem,3vw,2.5rem)] font-black tracking-tighter text-white leading-tight">{ar ? selectedBuilding?.nameAr : selectedBuilding?.nameEn}</h2>
                    <p className="text-white/50 text-[clamp(0.875rem,1.2vw,1rem)] leading-relaxed font-medium">
                      {ar ? selectedBuilding?.descAr : selectedBuilding?.descEn}
                    </p>
                  </div>

                  {/* Floor Guide as Accordion */}
                  <div className="space-y-4">
                    {selectedBuilding?.floors.map((floor, fIdx) => (
                      <AccordionItem
                        key={fIdx}
                        floor={floor}
                        ar={ar}
                        isAdmin={isAdmin}
                        isOpen={activeFloorIdx === fIdx}
                        onClick={() => setActiveFloorIdx(fIdx)}
                      />
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Right Section (60%): Panoramic Map with Premium Hero Card */}
        <div className="w-[60%] relative bg-neutral-900 overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={selectedBuildingId || "campus"}
              initial={{ opacity: 0, scale: 1.05 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ duration: 0.8, ease: "circOut" }}
              className="absolute inset-0"
            >
              <img
                src={selectedBuilding?.imageUrl || "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?auto=format&fit=crop&q=80&w=1600"}
                className="w-full h-full object-cover transition-transform duration-[20s] ease-linear group-hover/map:scale-110"
                alt="Panoramic View"
              />
              <div className="absolute inset-0 bg-gradient-to-l from-black/90 via-black/30 to-transparent" />
              <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,transparent_0%,rgba(0,0,0,0.4)_100%)]" />
            </motion.div>
          </AnimatePresence>

          {/* Premium Floating Hero Card */}
          {selectedBuilding && (
            <motion.div
              initial={{ opacity: 0, y: 30, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.6, delay: 0.2, ease: "backOut" }}
              className="absolute bottom-12 ltr:right-12 rtl:left-12 w-[420px] cyber-glass p-10 rounded-[3.5rem] border border-[#ff2d86]/20 shadow-[0_50px_100px_rgba(0,0,0,0.7),inset_0_0_40px_rgba(255,45,134,0.05)] z-20 overflow-hidden"
            >
              {/* Subtle light streak */}
              <div className="absolute -top-1/2 -left-1/2 w-[200%] h-[200%] bg-[conic-gradient(from_0deg,transparent,rgba(255,45,134,0.03),transparent)] animate-[spin_10s_linear_infinite]" />

              <div className="relative z-10">
                <div className="flex justify-between items-start mb-8">
                  <Badge className="bg-[#10b981] text-white border-none px-5 py-2 text-[11px] font-black uppercase tracking-[0.2em] shadow-[0_0_20px_rgba(16,185,129,0.4)]">
                    {ar ? selectedBuilding.tag : selectedBuilding.tagEn}
                  </Badge>
                  <div className="flex items-center gap-3 px-4 py-2 bg-white/5 rounded-full border border-white/10">
                    <div className="w-2 h-2 rounded-full bg-[#10b981] animate-pulse" />
                    <span className="text-[10px] font-black text-white/50 uppercase tracking-widest">{ar ? "نشط حالياً" : "Active Now"}</span>
                  </div>
                </div>

                <h3 className="text-[clamp(2.5rem,4vw,3.5rem)] font-black text-white mb-6 leading-[0.95] tracking-tighter text-glow-pink">
                  {ar ? selectedBuilding.nameAr : selectedBuilding.nameEn}
                </h3>

                <div className="space-y-8 mb-10">
                  <p className="text-white/70 text-base font-medium leading-relaxed">
                    {ar ? selectedBuilding.descAr : selectedBuilding.descEn}
                  </p>

                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="h-[1px] flex-1 bg-white/10" />
                      <span className="text-[10px] font-black text-[#10b981] uppercase tracking-[0.3em]">
                        {ar ? "التخصصات الأكاديمية" : "Academic Specialties"}
                      </span>
                      <div className="h-[1px] flex-1 bg-white/10" />
                    </div>
                    <div className="flex flex-wrap gap-2.5">
                      {selectedBuilding.tags.map((tag, i) => (
                        <span key={i} className="px-4 py-1.5 rounded-xl bg-white/5 border border-white/10 text-[11px] font-black text-white/90 hover:border-[#10b981]/30 transition-colors">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <Button
                  onClick={() => window.open(selectedBuilding.mapUrl, '_blank')}
                  className="w-full py-8 rounded-[2rem] bg-[#ff2d86] text-white font-black text-base shadow-[0_20px_50px_rgba(255,45,134,0.3)] hover:scale-[1.02] active:scale-[0.98] transition-all group overflow-hidden relative"
                >
                  <div className="absolute inset-0 bg-white/20 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 ease-in-out" />
                  <Navigation className="w-5 h-5 ltr:mr-3 rtl:ml-3" />
                  {ar ? "فتح الموقع في الخرائط" : "Open Location in Maps"}
                </Button>
              </div>
            </motion.div>
          )}

          {/* Pulse Dots for overall view */}
          {!selectedBuildingId && filteredBuildings.map((b, idx) => (
            <PulseDot key={b.id} building={b} ar={ar} index={idx} onClick={() => setSelectedBuildingId(b.id)} />
          ))}
        </div>
      </div>

      {/* Mobile Experience */}
      <div className="lg:hidden flex flex-col min-h-screen pt-24 pb-20 px-5 space-y-8 overflow-x-hidden relative">
        <div className="space-y-4">
          <div className="flex flex-col gap-2">
            <PageHeader
              title={ar ? "دليل المباني" : "Building Guide"}
              subtitle={ar ? "تصفح سريع وتصميم هندسي دقيق" : "Fast navigation & precise engineering design"}
              icon={<Building2 className="w-6 h-6 text-[#ff2d86]" />}
            />
            <div className="h-1 w-20 bg-[#ff2d86] rounded-full shadow-[0_0_10px_rgba(255,45,134,0.5)]" />
          </div>

          {/* Floating Top Search Mobile */}
          <div className="relative group">
            <div className="absolute inset-y-0 ltr:left-5 rtl:right-5 flex items-center pointer-events-none">
              <Search className="h-5 w-5 text-muted-foreground group-focus-within:text-[#ff2d86] transition-colors" />
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={ar ? "ابحث عن رقم قاعة أو مبنى..." : "Search room # or building..."}
              className="w-full ltr:pl-14 rtl:pr-14 py-5 rounded-[2rem] bg-[#0a0a0a]/80 backdrop-blur-2xl border border-[#ff2d86]/20 outline-none transition-all font-black text-base shadow-[0_20px_50px_rgba(0,0,0,0.5)] focus:border-[#ff2d86]/50 focus:ring-4 focus:ring-[#ff2d86]/10"
            />
          </div>
        </div>

        {/* Stacked Cards: Horizontal Layout (Image Right, Text Left) */}
        <div className="grid grid-cols-1 gap-4">
          {filteredBuildings.map((b, i) => (
            <motion.div
              key={b.id}
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.05 }}
              onClick={() => setSelectedBuildingId(b.id)}
              className="relative h-32 rounded-3xl bg-neutral-900 border border-white/10 flex overflow-hidden group active:scale-95 transition-all"
            >
              <div className="flex-1 p-5 flex flex-col justify-center text-right">
                <Badge className="w-fit mb-2 bg-primary/20 text-primary border-primary/30 text-[9px] uppercase font-black px-2 py-0.5">
                  {ar ? b.tag : b.tagEn}
                </Badge>
                <h3 className="text-base font-black text-white leading-tight mb-1">{ar ? b.nameAr : b.nameEn}</h3>
                <p className="text-[10px] text-white/40 font-bold uppercase tracking-widest">{ar ? "اضغط للتفاصيل" : "Tap for details"}</p>
              </div>
              <div className="w-32 h-full shrink-0 relative">
                <img src={b.imageUrl} className="w-full h-full object-cover" alt={b.nameEn} />
                <div className="absolute inset-0 bg-gradient-to-r from-neutral-900 to-transparent" />
              </div>
            </motion.div>
          ))}
        </div>

        {/* Mobile Bottom Sheet (80% Height) */}
        <AnimatePresence>
          {selectedBuildingId && (
            <>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => { setSelectedBuildingId(null); setSelectedItem(null); }}
                className="fixed inset-0 bg-black/90 backdrop-blur-md z-[500]"
              />
              <motion.div
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0, y: 20 }}
                transition={{ type: "spring", damping: 25, stiffness: 200 }}
                className="fixed inset-4 md:inset-auto md:left-1/2 md:top-1/2 md:-translate-x-1/2 md:-translate-y-1/2 md:w-[500px] md:h-[80vh] bg-[#050505] border border-[#ff2d86]/30 rounded-[3.5rem] z-[501] flex flex-col shadow-[0_50px_150px_rgba(0,0,0,1)] overflow-hidden"
              >
                <AnimatePresence mode="wait">
                  {!selectedItem ? (
                    <motion.div
                      key="building-view"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      className="flex flex-col h-full"
                    >
                      {/* Hero Image Section */}
                      <div className="relative h-64 shrink-0 overflow-hidden">
                        <img src={selectedBuilding?.imageUrl} className="w-full h-full object-cover" alt="" />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#050505] to-transparent" />
                        <button
                          onClick={() => setSelectedBuildingId(null)}
                          className="absolute top-6 ltr:right-6 rtl:left-6 w-12 h-12 bg-black/40 backdrop-blur-md rounded-2xl text-white flex items-center justify-center active:scale-90 transition-transform border border-white/10"
                        >
                          <X className="w-6 h-6" />
                        </button>
                      </div>

                      <div className="px-8 -mt-12 relative z-10 space-y-6 flex-1 overflow-hidden flex flex-col">
                        <div className="flex justify-between items-start">
                          <div className="space-y-2">
                            <Badge className="bg-[#ff2d86]/20 text-[#ff2d86] border-[#ff2d86]/30 text-[9px] font-black uppercase tracking-[0.2em] px-3 py-1">
                              {ar ? selectedBuilding?.tag : selectedBuilding?.tagEn}
                            </Badge>
                            <h3 className="text-3xl font-black text-white tracking-tighter leading-tight">{ar ? selectedBuilding?.nameAr : selectedBuilding?.nameEn}</h3>
                          </div>
                          <div className="flex flex-col items-end gap-2">
                            <div className="px-4 py-2 bg-[#ff2d86] rounded-2xl shadow-[0_10px_20px_rgba(255,45,134,0.3)]">
                              <span className="text-sm font-black text-white">{selectedBuilding?.id} {ar ? "مبنى" : "Bldg"}</span>
                            </div>
                          </div>
                        </div>

                        <p className="text-sm text-white/50 font-medium leading-relaxed">{ar ? selectedBuilding?.descAr : selectedBuilding?.descEn}</p>

                        {/* Floor Selector */}
                        <div className="flex overflow-x-auto no-scrollbar gap-2 shrink-0 pb-2">
                          {selectedBuilding?.floors.map((floor, idx) => (
                            <button
                              key={idx}
                              onClick={() => setActiveFloorIdx(idx)}
                              className={cn(
                                "px-6 py-3 rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all shrink-0 border",
                                activeFloorIdx === idx
                                  ? "bg-[#ff2d86] text-white border-[#ff2d86] shadow-[0_10px_20px_rgba(255,45,134,0.2)]"
                                  : "bg-white/5 text-white/40 border-white/10 hover:border-white/20"
                              )}
                            >
                              {ar ? floor.levelAr : floor.levelEn}
                            </button>
                          ))}
                          <Button
                            variant="outline"
                            className="px-6 h-10 rounded-2xl border-white/10 bg-white/5 text-white/70 font-black text-[10px] uppercase tracking-widest"
                            onClick={() => window.open(selectedBuilding?.mapUrl, '_blank')}
                          >
                            <MapPin className="w-3 h-3 ltr:mr-2 rtl:ml-2" />
                            {ar ? "الموقع" : "Location"}
                          </Button>
                        </div>

                        <div className="flex-1 overflow-y-auto custom-scrollbar pb-6 space-y-4">
                          <div className="flex items-center gap-3">
                            <div className="h-[1px] flex-1 bg-white/10" />
                            <span className="text-[10px] font-black text-white/30 uppercase tracking-[0.3em]">{ar ? "القاعات والمختبرات" : "Halls & Labs"}</span>
                            <div className="h-[1px] flex-1 bg-white/10" />
                          </div>

                          <div className="grid grid-cols-1 gap-3">
                            {selectedBuilding?.floors[activeFloorIdx]?.wings?.map((wing: any) => (
                              wing.items.map((item: any, iIdx: number) => (
                                <HallItem key={iIdx} item={item} ar={ar} isAdmin={isAdmin} onClick={() => setSelectedItem(item)} />
                              ))
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Fixed Bottom Button for Mobile */}
                      <div className="p-8 bg-[#0a0a0a] border-t border-white/5 shrink-0">
                        <Button
                          className="w-full py-7 rounded-3xl bg-[#ff2d86] text-white font-black text-lg shadow-[0_0_50px_rgba(255,45,134,0.4)] active:scale-95 transition-transform"
                          onClick={() => window.open(selectedBuilding?.mapUrl, '_blank')}
                        >
                          <Navigation className="w-5 h-5 ltr:mr-3 rtl:ml-3" />
                          {ar ? "فتح في الخرائط" : "Open in Maps"}
                        </Button>
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="item-view"
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 20 }}
                      className="flex flex-col h-full p-8"
                    >
                      <div className="flex items-center justify-between mb-10">
                        <button
                          onClick={() => setSelectedItem(null)}
                          className="flex items-center gap-2 text-[#ff2d86] font-black text-sm group"
                        >
                          {ar ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
                          {ar ? "العودة للمبنى" : "Back to building"}
                        </button>
                        <button
                          onClick={() => { setSelectedBuildingId(null); setSelectedItem(null); }}
                          className="w-10 h-10 bg-white/5 rounded-xl text-white/40 flex items-center justify-center"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      </div>

                      <div className="flex-1 flex flex-col items-center text-center justify-center space-y-8">
                        <div className={cn(
                          "w-24 h-24 rounded-[2.5rem] flex items-center justify-center text-[#ff2d86] bg-[#ff2d86]/10 border border-[#ff2d86]/20 shadow-[0_20px_50px_rgba(255,45,134,0.2)]",
                        )}>
                          {selectedItem.type === 'lab' ? <Microscope className="w-12 h-12" /> :
                            selectedItem.type === 'room' ? <BookOpen className="w-12 h-12" /> :
                              selectedItem.type === 'office' ? <User2 className="w-12 h-12" /> : <MapPin className="w-12 h-12" />}
                        </div>

                        <div className="space-y-4">
                          <Badge className="bg-[#ff2d86]/20 text-[#ff2d86] border-[#ff2d86]/30 text-[10px] font-black uppercase tracking-[0.2em] px-4 py-1">
                            {ar ? (selectedItem.type === 'lab' ? 'مختبر هندسي' : 'قاعة تدريسية') : selectedItem.type}
                          </Badge>
                          <h2 className="text-5xl font-black text-white tracking-tighter">{ar ? selectedItem.nameAr : selectedItem.nameEn}</h2>
                          <p className="text-white/40 font-medium">
                            {ar ? `يقع في ${selectedBuilding?.nameAr} - ${selectedBuilding?.floors[activeFloorIdx]?.levelAr}` :
                              `Located in ${selectedBuilding?.nameEn} - ${selectedBuilding?.floors[activeFloorIdx]?.levelEn}`}
                          </p>
                        </div>

                        <div className="w-full grid grid-cols-2 gap-4 pt-10">
                          <div className="p-6 rounded-3xl bg-white/5 border border-white/10 flex flex-col items-center gap-3">
                            <FlaskConical className="w-6 h-6 text-[#ff2d86]" />
                            <span className="text-[10px] font-black text-white/30 uppercase tracking-widest">{ar ? "المرافق" : "Facilities"}</span>
                            <span className="text-sm font-black text-white">{ar ? "متاحة" : "Available"}</span>
                          </div>
                          <div className="p-6 rounded-3xl bg-white/5 border border-white/10 flex flex-col items-center gap-3">
                            <DoorOpen className="w-6 h-6 text-[#ff2d86]" />
                            <span className="text-[10px] font-black text-white/30 uppercase tracking-widest">{ar ? "الحالة" : "Status"}</span>
                            <span className="text-sm font-black text-white">{ar ? "نشط" : "Active"}</span>
                          </div>
                        </div>
                      </div>

                      <Button
                        className="w-full py-8 rounded-3xl bg-[#ff2d86] text-white font-black text-lg shadow-[0_0_50px_rgba(255,45,134,0.4)] mt-10"
                        onClick={() => setSelectedItem(null)}
                      >
                        {ar ? "حسناً، فهمت" : "Got it"}
                      </Button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Mobile Experience Content */}
      </div>
    </div>
  );
}

const BuildingTabItem = forwardRef<HTMLButtonElement, { building: Building; ar: boolean; onClick: () => void }>(
  ({ building, ar, onClick }, ref) => (
    <motion.button
      ref={ref}
      whileHover={{ x: 8 }}
      onClick={onClick}
      className="w-full p-5 rounded-3xl bg-white/[0.03] border border-white/5 hover:border-[#ff2d86]/30 hover:bg-white/[0.08] transition-all flex items-center gap-5 group text-right ltr:text-left shadow-lg"
    >
      <div className="w-14 h-14 rounded-2xl overflow-hidden shrink-0 border border-white/10 group-hover:border-[#ff2d86]/50 transition-colors">
        <img src={building.imageUrl} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" alt={building.nameEn} />
      </div>
      <div className="flex-1">
        <h4 className="text-base font-black text-white group-hover:text-[#ff2d86] transition-colors leading-tight">
          {ar ? building.nameAr : building.nameEn}
        </h4>
        <p className="text-[10px] text-white/30 font-black mt-1 uppercase tracking-widest flex items-center gap-2">
          <span className="w-1 h-1 rounded-full bg-[#ff2d86]/50" />
          {ar ? building.tag : building.tagEn}
        </p>
      </div>
      <ArrowLeft className="w-5 h-5 text-white/10 group-hover:text-[#ff2d86] transition-all ltr:rotate-180 group-hover:translate-x-[-4px]" />
    </motion.button>
  ));

BuildingTabItem.displayName = "BuildingTabItem";

const AccordionItem = forwardRef<HTMLDivElement, { floor: BuildingFloor; ar: boolean; isAdmin: boolean; isOpen: boolean; onClick: () => void }>(
  ({ floor, ar, isAdmin, isOpen, onClick }, ref) => (
    <div
      ref={ref}
      className={cn(
        "rounded-[2.5rem] border overflow-hidden transition-all duration-500",
        isOpen ? "bg-[#ff2d86]/5 border-[#ff2d86]/30 shadow-[0_20px_50px_rgba(255,45,134,0.1)]" : "bg-white/[0.02] border-white/5 hover:border-white/20"
      )}>
      <button
        onClick={onClick}
        className="w-full p-7 flex items-center justify-between group"
      >
        <div className="flex items-center gap-5">
          <div className={cn(
            "w-12 h-12 rounded-[1.25rem] flex items-center justify-center transition-all duration-500",
            isOpen ? "bg-[#ff2d86] text-white shadow-[0_0_20px_rgba(255,45,134,0.4)]" : "bg-white/5 text-white/40 group-hover:bg-white/10 group-hover:text-white"
          )}>
            <Layers className="w-6 h-6" />
          </div>
          <div className="text-right ltr:text-left">
            <span className={cn("text-lg font-black block transition-colors", isOpen ? "text-white" : "text-white/80")}>
              {ar ? floor.levelAr : floor.levelEn}
            </span>
            <span className="text-[10px] font-black text-white/30 uppercase tracking-[0.2em]">
              {floor.wings?.length || 0} {ar ? "أقسام" : "Sections"}
            </span>
          </div>
        </div>
        <div className={cn("w-10 h-10 rounded-full flex items-center justify-center transition-all duration-500", isOpen ? "rotate-180 bg-[#ff2d86]/20 text-[#ff2d86]" : "text-white/20 group-hover:text-white")}>
          <ChevronDown className="w-6 h-6" />
        </div>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="p-8 pt-0 space-y-10">
              {(floor.wings || floor.sections || []).map((section: any, sIdx: number) => (
                <div key={sIdx} className="space-y-6">
                  <div className="flex items-center gap-4">
                    <div className="w-1.5 h-6 bg-[#ff2d86] rounded-full shadow-[0_0_10px_rgba(255,45,134,0.5)]" />
                    <h4 className="text-xs font-black text-white uppercase tracking-[0.3em]">
                      {ar ? section.titleAr : section.titleEn}
                    </h4>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {(section.items || []).map((item: any, iIdx: number) => (
                      <HallItem key={iIdx} item={item} ar={ar} isAdmin={isAdmin} />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  ));

AccordionItem.displayName = "AccordionItem";

const HallItem = forwardRef<HTMLDivElement, { item: BuildingItem; ar: boolean; isAdmin: boolean; onClick?: () => void }>(
  ({ item, ar, isAdmin, onClick }, ref) => (
    <div
      ref={ref}
      onClick={onClick}
      className={cn(
        "flex items-center justify-between p-5 rounded-[2rem] bg-white/[0.04] border transition-all duration-300 group/hall cursor-pointer",
        item.type === 'lab'
          ? "border-[#ff2d86]/20 hover:border-[#ff2d86] shadow-[inset_0_0_20px_rgba(255,45,134,0.02)] hover:shadow-[0_0_30px_rgba(255,45,134,0.1)]"
          : "border-white/5 hover:border-white/30"
      )}>
      <div className="flex items-center gap-5">
        <div className={cn(
          "w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-300 shrink-0 shadow-lg",
          item.type === 'lab' ? "bg-[#ff2d86]/10 text-[#ff2d86] group-hover/hall:scale-110" : "bg-white/5 text-white/40"
        )}>
          {item.type === 'lab' ? <Microscope className="w-6 h-6" /> :
            item.type === 'room' ? <BookOpen className="w-6 h-6" /> :
              item.type === 'office' ? <User2 className="w-6 h-6" /> : <MapPin className="w-6 h-6" />}
        </div>
        <div className="text-right ltr:text-left">
          <h5 className={cn(
            "text-base font-black leading-tight transition-colors",
            item.type === 'lab' ? "text-[#ff2d86]" : "text-white/90 group-hover/hall:text-white"
          )}>
            {ar ? item.nameAr : item.nameEn}
          </h5>
          <span className="text-[10px] text-white/30 font-black uppercase tracking-widest mt-1 block">
            {ar ? (item.type === 'lab' ? 'مختبر هندسي' : 'قاعة تدريسية') : item.type}
          </span>
        </div>
      </div>

      {isAdmin && (
        <div className="flex gap-2 opacity-0 group-hover/hall:opacity-100 transition-all duration-300 translate-x-2 group-hover/hall:translate-x-0">
          <button className="w-10 h-10 flex items-center justify-center bg-blue-600/20 hover:bg-blue-600 rounded-xl text-blue-400 hover:text-white transition-all border border-blue-600/30">
            <Edit2 className="w-4 h-4" />
          </button>
          <button className="w-10 h-10 flex items-center justify-center bg-red-600/20 hover:bg-red-600 rounded-xl text-red-400 hover:text-white transition-all border border-red-600/30">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  ));

HallItem.displayName = "HallItem";

const PulseDot = forwardRef<HTMLDivElement, { building: Building; ar: boolean; index: number; onClick: () => void }>(
  ({ building, ar, index, onClick }, ref) => {
    const positions = [
      { top: '30%', left: '25%' },
      { top: '45%', left: '60%' },
      { top: '20%', left: '75%' },
      { top: '70%', left: '40%' },
      { top: '60%', left: '80%' },
      { top: '25%', left: '45%' },
      { top: '55%', left: '20%' },
      { top: '80%', left: '65%' },
    ];
    const pos = positions[index % positions.length];

    const { theme } = usePreferences();
    const isPinkTheme = theme === 'pink';

    const colors = isPinkTheme
      ? ['#ff2d86', '#ff4d94', '#ff70a6', '#ff99c8']
      : ['#ff2d86', '#00e5ff', '#10b981', '#3b82f6'];
    const color = colors[index % colors.length];

    return (
      <motion.div
        ref={ref}
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: index * 0.1, type: "spring", damping: 12 }}
        style={pos}
        className="absolute z-10 group/dot"
      >
        <div className="relative cursor-pointer" onClick={onClick}>
          <div
            className="w-6 h-6 rounded-full relative z-10 flex items-center justify-center border-4 border-black"
            style={{ backgroundColor: color, boxShadow: `0 0 30px ${color}` }}
          >
            <div className="w-2 h-2 bg-white rounded-full" />
          </div>
          <div
            className="absolute inset-0 w-6 h-6 rounded-full animate-ping opacity-75"
            style={{ backgroundColor: color }}
          />
          <div
            className="absolute -inset-4 rounded-full blur-xl opacity-0 group-hover/dot:opacity-100 transition-opacity duration-500"
            style={{ backgroundColor: `${color}33` }}
          />

          <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-6 opacity-0 group-hover/dot:opacity-100 group-hover/dot:-translate-y-3 transition-all duration-500 pointer-events-none whitespace-nowrap z-[100]">
            <div
              className="cyber-glass px-6 py-4 rounded-[1.5rem] text-sm font-black text-white shadow-[0_30px_60px_rgba(0,0,0,0.8)] flex items-center gap-4"
              style={{ borderColor: `${color}80` }}
            >
              <div className="w-12 h-12 rounded-xl overflow-hidden border border-white/10 shrink-0">
                <img src={building.imageUrl} className="w-full h-full object-cover" alt="" />
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-black uppercase tracking-widest mb-1" style={{ color }}>{ar ? building.tag : building.tagEn}</span>
                <span className="text-base">{ar ? building.nameAr : building.nameEn}</span>
              </div>
            </div>
            <div
              className="w-4 h-4 rotate-45 mx-auto -mt-2 border-b border-r backdrop-blur-md"
              style={{ backgroundColor: `${color}33`, borderColor: `${color}4D` }}
            />
          </div>
        </div>
      </motion.div>
    );
  }
);

PulseDot.displayName = "PulseDot";

const MobileBuildingCard = forwardRef<HTMLDivElement, { building: Building; ar: boolean; index: number; onClick: () => void }>(
  ({ building, ar, index, onClick }, ref) => (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, x: -30 }}
      whileInView={{ opacity: 1, x: 0 }}
      viewport={{ once: true }}
      transition={{ delay: index * 0.05, duration: 0.6 }}
      onClick={onClick}
      className="relative h-40 rounded-[2.5rem] overflow-hidden border border-white/10 group active:scale-[0.96] transition-all duration-300 shadow-2xl"
    >
      <img src={building.imageUrl} className="absolute inset-0 w-full h-full object-cover group-hover:scale-110 transition-transform duration-[2s]" alt={building.nameEn} />
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent" />
      <div className="absolute inset-0 border-2 border-transparent group-hover:border-primary/30 transition-colors rounded-[2.5rem]" />

      <div className="absolute inset-0 p-8 flex flex-col justify-center items-center text-center">
        <Badge className="mb-4 bg-primary text-primary-foreground border-none text-[9px] font-black uppercase tracking-[0.2em] px-4 py-1 shadow-lg shadow-primary/20">
          {ar ? building.tag : building.tagEn}
        </Badge>
        <h3 className="text-3xl font-black text-white text-glow-primary leading-none tracking-tighter mb-4 font-['Tajawal']">{ar ? building.nameAr : building.nameEn}</h3>
        <div className="flex items-center gap-3 bg-black/40 backdrop-blur-md px-4 py-2 rounded-full border border-white/10">
          <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse shadow-[0_0_10px_rgba(var(--primary),0.5)]" />
          <p className="text-[10px] text-white/70 font-black uppercase tracking-widest">{ar ? "تصفح القاعات" : "Explore Halls"}</p>
        </div>
      </div>
    </motion.div>
  ));

MobileBuildingCard.displayName = "MobileBuildingCard";

const getItemEmoji = (type: string) => {
  switch (type) {
    case 'lab': return '🧪';
    case 'office': return '👨‍🏫';
    case 'room': return '🚪';
    case 'dept': return '🏢';
    default: return '📍';
  }
};
