import { useState, useMemo, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  MapPin, Navigation, Building2, ExternalLink, Search, X,
  CheckCircle2, ChevronDown, ChevronUp, Layers, User2, FlaskConical, DoorOpen, Plus
} from "lucide-react";
import { usePreferences } from "@/contexts/PreferencesContext";
import { useAuth } from "@/contexts/AuthContext";
import PageHeader from "@/components/PageHeader";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/lib/supabase";
import { toast } from "sonner";
import { type Building, type BuildingFloor, type BuildingWing, type BuildingItem } from "@/data/buildings";



export default function CampusMap() {
  const { lang, dir } = usePreferences();
  const { user } = useAuth();
  const navigate = useNavigate();
  const ar = lang === "ar";
  const [searchQuery, setSearchQuery] = useState("");
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchBuildings() {
      try {
        setIsLoading(true);
        console.log("Attempting to fetch buildings from Supabase...");

        const { data, error } = await supabase
          .from("buildings")
          .select("*")
          .order("id", { ascending: true });

        if (error) {
          console.error("Supabase error:", error);
          throw error;
        }

        if (!data || data.length === 0) {
          console.warn("No buildings found in Supabase. Falling back to local data.");
          const { buildings: localBuildings } = await import("@/data/buildings");
          setBuildings(localBuildings);
        } else {
          console.log(`Successfully fetched ${data.length} buildings from Supabase.`);
          // Map snake_case to camelCase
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
        console.error("Critical Fetch Error:", err.message);
        toast.error(ar ? "فشل الاتصال بقاعدة البيانات. تم تفعيل نظام الطوارئ." : "Database connection failed. Emergency fallback enabled.");

        // Fallback to local data
        try {
          const { buildings: localBuildings } = await import("@/data/buildings");
          setBuildings(localBuildings);
        } catch (localErr) {
          console.error("Local fallback also failed:", localErr);
        }
      } finally {
        setIsLoading(false);
      }
    }
    fetchBuildings();
  }, [ar]);

  // Allowed admin emails
  const ALLOWED_EMAILS = [
    "mocvskhfssr@gmail.com",
    "mohammedsaqer151@gmail.com"
  ];
  const isAdmin = user && user.email && ALLOWED_EMAILS.includes(user.email.toLowerCase());

  const filteredBuildings = useMemo(() => {
    if (!searchQuery.trim()) return buildings;
    const query = searchQuery.toLowerCase();

    return buildings.filter(b =>
      b.nameAr.toLowerCase().includes(query) ||
      b.nameEn.toLowerCase().includes(query) ||
      b.descAr.toLowerCase().includes(query) ||
      b.descEn.toLowerCase().includes(query) ||
      b.tags.some(t => t.toLowerCase().includes(query)) ||
      b.id.toString() === query
    );
  }, [searchQuery, buildings]);

  return (
    <motion.div
      dir={dir}
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      className="min-h-screen pb-20"
    >
      <div className="max-w-[1440px] mx-auto px-4 md:px-8 pt-28 pb-10">
        <PageHeader
          title={ar ? "مواقع المباني" : "Campus Map"}
          subtitle={ar
            ? "دليل شامل لمباني الحرم الجامعي — ابحث عن القاعات أو المكاتب أو الدكاترة."
            : "Complete guide to BAU campus buildings — search for rooms, offices, or doctors."}
          icon={<Building2 className="w-6 h-6 text-primary dark:text-accent" />}
        />

        {isLoading ? (
          <div className="flex justify-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
          </div>
        ) : (
          <>
            <div className="max-w-3xl mx-auto mb-10 px-2 flex flex-col sm:flex-row gap-4">
              <div className="relative group flex-1">
                <div className="absolute inset-y-0 ltr:left-4 rtl:right-4 flex items-center pointer-events-none">
                  <Search className="h-5 w-5 text-muted-foreground" />
                </div>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={ar ? "ابحث عن قاعة، دكتور، قسم..." : "Search for a room, doctor, dept..."}
                  className="w-full ltr:pl-12 rtl:pr-12 py-4 rounded-[1.5rem] bg-white dark:bg-white/[0.03] border border-neutral-200 dark:border-white/10 outline-none transition-all font-bold text-sm"
                />
              </div>
              {isAdmin && (
                <button
                  onClick={() => navigate("/admin?tab=buildings&openModal=true")}
                  className="px-6 py-4 bg-primary text-white rounded-[1.5rem] font-black flex items-center justify-center gap-2 hover:bg-primary/90 transition-colors shadow-lg shadow-primary/20 shrink-0"
                >
                  <Plus className="w-5 h-5" />
                  {ar ? "إضافة مبنى" : "Add Building"}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              <AnimatePresence mode="popLayout">
                {filteredBuildings.map((b, i) => (
                  <BuildingCard key={b.id} b={b} i={i} ar={ar} searchQuery={searchQuery} dir={dir} isAdmin={isAdmin} />
                ))}
              </AnimatePresence>
            </div>

            {filteredBuildings.length === 0 && (
              <div className="py-20 text-center">
                <h3 className="text-xl font-black">{ar ? "لم يتم العثور على نتائج" : "No results found"}</h3>
              </div>
            )}
          </>
        )}
      </div>
    </motion.div>
  );
}

const BuildingCard = ({ b, i, ar, searchQuery, dir, isAdmin }: { b: Building; i: number; ar: boolean; searchQuery: string; dir: string; isAdmin: boolean }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeFloorIdx, setActiveFloorIdx] = useState(0);
  const navigate = useNavigate();

  // Scroll Lock Implementation
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.body.style.overflow = "unset";
    };
  }, [isOpen]);

  // Automatically switch to the floor where the searched item is located
  useMemo(() => {
    if (searchQuery && isOpen) {
      const q = searchQuery.toLowerCase();
      const floorIdx = b.floors.findIndex(f =>
        (f.wings || f.sections || []).some((s: any) =>
          (s.items || []).some((item: any) =>
            item.nameAr.toLowerCase().includes(q) ||
            item.nameEn.toLowerCase().includes(q)
          )
        )
      );
      if (floorIdx !== -1) setActiveFloorIdx(floorIdx);
    }
  }, [searchQuery, isOpen, b.floors]);

  const getItemIcon = (type: BuildingItem["type"]) => {
    switch (type) {
      case "lab": return "🧪";
      case "office": return "👨‍🏫";
      case "room": return "🚪";
      case "dept": return "🏢";
      default: return "📍";
    }
  };

  return (
    <>
      <motion.div
        layout
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        transition={{ delay: i * 0.05 }}
        onClick={() => setIsOpen(true)}
        className="group relative flex flex-col rounded-[2rem] overflow-hidden border border-neutral-200 dark:border-white/10 bg-white dark:bg-white/5 hover:shadow-2xl transition-all cursor-pointer h-full"
      >
        <div className="relative h-40 overflow-hidden">
          <img src={b.imageUrl} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" alt={b.nameEn} />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent" />
          <div className="absolute bottom-4 left-4 right-4 flex justify-between items-end">
            <span className="text-white text-lg font-black">{ar ? b.nameAr : b.nameEn}</span>
            <div className="bg-white/20 backdrop-blur-md px-2 py-1 rounded-lg border border-white/30 text-[10px] text-white font-bold">
              {ar ? b.tag : b.tagEn}
            </div>
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {isOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsOpen(false)}
              className="absolute inset-0 bg-black/80 backdrop-blur-xl"
            />

            <motion.div
              layoutId={`building-${b.id}`}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="relative w-full max-w-4xl bg-white dark:bg-neutral-900 rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col md:flex-row max-h-[90vh]"
            >
              <div className="md:w-1/3 relative h-48 md:h-auto">
                <img src={b.imageUrl} className="w-full h-full object-cover" alt={b.nameEn} />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent flex flex-col justify-end p-8">
                  <h3 className="text-white text-3xl font-black mb-2">{ar ? b.nameAr : b.nameEn}</h3>
                  <p className="text-white/70 text-sm font-medium">{ar ? b.descAr : b.descEn}</p>
                </div>
                <button
                  onClick={() => setIsOpen(false)}
                  className="absolute top-6 right-6 w-12 h-12 rounded-full bg-black/40 text-white flex items-center justify-center hover:bg-black/60 transition-all border border-white/20"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>

              <div className="flex-1 p-8 overflow-y-auto">
                <div className="flex flex-wrap gap-2 mb-8">
                  {b.floors.map((floor, idx) => (
                    <button
                      key={idx}
                      onClick={() => setActiveFloorIdx(idx)}
                      className={cn(
                        "px-6 py-2.5 rounded-xl font-black text-sm transition-all",
                        activeFloorIdx === idx
                          ? "bg-primary text-white shadow-lg shadow-primary/20"
                          : "bg-neutral-100 dark:bg-white/5 text-muted-foreground hover:bg-neutral-200"
                      )}
                    >
                      {ar ? floor.levelAr : floor.levelEn}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-1 gap-8">
                  <div className="md:col-span-8 space-y-6">
                    {(b.floors[activeFloorIdx].wings || b.floors[activeFloorIdx].sections || []).map((section: any, sIdx: number) => (
                      <div key={sIdx} className="space-y-3">
                        <h4 className="text-sm font-black text-primary border-b pb-1">{ar ? section.titleAr : section.titleEn}</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {(section.items || []).map((item: any, iIdx: number) => (
                            <div key={iIdx} className="flex items-center gap-2 p-3 rounded-xl bg-neutral-50 dark:bg-white/5 border border-neutral-100 dark:border-white/5">
                              <span className="text-lg">{getItemIcon(item.type)}</span>
                              <span className="text-xs font-bold">{ar ? item.nameAr : item.nameEn}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="pt-8 border-t border-neutral-100 dark:border-white/5 flex flex-col sm:flex-row gap-4">
                    <a href={b.mapUrl} target="_blank" rel="noopener noreferrer" className="flex-1 flex items-center justify-center gap-2 px-8 py-4 rounded-2xl bg-primary text-white font-black hover:bg-primary/90 transition-all shadow-xl shadow-primary/20">
                      <Navigation className="w-5 h-5" /> {ar ? "فتح في الخريطة" : "Open in Maps"}
                    </a>
                    {isAdmin && (
                      <button
                        onClick={() => {
                          setIsOpen(false);
                          navigate(`/admin?tab=buildings&editId=${b.id}&openModal=true`);
                        }}
                        className="flex-1 flex items-center justify-center gap-2 px-8 py-4 rounded-2xl bg-secondary text-white font-black hover:bg-secondary/90 transition-all"
                      >
                        {ar ? "تعديل البيانات" : "Edit Building"}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
