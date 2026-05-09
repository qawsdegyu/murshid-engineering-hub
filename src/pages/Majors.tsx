/**
 * Majors.tsx — Stage 2: Premium Bento Grid
 * Clicking a card navigates to /major/:id
 */
import React from "react";
import { m, type Variants } from "framer-motion";
import * as LucideIcons from "lucide-react";
import { GraduationCap, ChevronRight, Edit } from "lucide-react";
import { useNavigate } from "react-router-dom";
import PageHeader from "@/components/PageHeader";
import { usePreferences } from "@/contexts/PreferencesContext";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import { isUserAdmin } from "@/lib/admin";
import { majorsData } from "@/data/majorsData";
import { PAGE_IMPORTS, prefetchPage } from "@/lib/prefetch";

const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1 } },
};

const cardVariants: Variants = {
  hidden: { opacity: 0, scale: 0.95 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
  },
};

function getBentoClass(index: number): string {
  if (index === 0) return "md:col-span-8 md:row-span-2 md:h-[600px]";
  if (index === 1) return "md:col-span-4 md:row-span-2 md:h-[600px]";
  return "md:col-span-4 md:row-span-1 md:h-[320px]";
}

// Separate MajorCard component with forwardRef to fix Framer Motion warnings
const MajorCard = React.forwardRef<HTMLDivElement, {
  major: any;
  i: number;
  isAr: boolean;
  isAdmin: boolean;
  navigate: any;
  dir: string;
}>(({ major, i, isAr, isAdmin, navigate, dir }, ref) => {
  const Icon = (LucideIcons as any)[major.icon] || GraduationCap;
  const bentoClass = getBentoClass(i);

  return (
    <m.div
      ref={ref}
      variants={cardVariants}
      className={cn("relative group overflow-hidden rounded-2xl md:rounded-[2.5rem]", bentoClass)}
    >
      <m.button
        onClick={() => navigate(`/major/${major.id}`)}
        onMouseEnter={() => prefetchPage(PAGE_IMPORTS.MajorPage)}
        className={cn(
          "cyber-card cyber-shimmer w-full h-full p-0 flex flex-col md:flex-row overflow-hidden border-primary/20",
          "hover:border-primary/50 hover:shadow-[0_0_40px_rgba(0,255,255,0.2)] transition-all duration-700",
          "border-cyan-500/20", // Magic Prompt Glow
          i % 2 === 1 && "border-secondary/20 hover:border-secondary/50 hover:shadow-[0_0_40px_rgba(255,0,127,0.2)]"
        )}
      >
        {/* MOBILE LAYOUT: Horizontal Stacked (35% Image Right, 65% Content Left) - 120px Height */}
        <div className="md:hidden flex w-full h-[120px] flex-row-reverse relative overflow-hidden">
          {/* Image Area (35%) */}
          <div className="relative w-[35%] h-full overflow-hidden shrink-0">
            <img
              src={major.imageUrl}
              alt={major.name}
              loading="lazy"
              className="w-full h-full object-cover transition-transform duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-l from-black/80 via-black/20 to-transparent" />
          </div>

          {/* Content Area (65%) */}
          <div className="w-[65%] h-full p-4 flex flex-col justify-between text-start relative bg-slate-950/40 backdrop-blur-sm">
            <div className="space-y-1">
              <h3 className="text-lg font-black text-white leading-tight drop-shadow-lg line-clamp-1">
                {isAr ? major.nameAr : major.name}
              </h3>
              <p className="text-xs text-white/80 line-clamp-2 leading-relaxed font-bold">
                {isAr ? major.descriptionAr : major.description}
              </p>
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-white/10">
              <div className="flex items-center gap-2">
                <span className={cn(
                  "text-[9px] font-black uppercase tracking-widest",
                  i % 2 === 0 ? "text-primary" : "text-secondary"
                )}>
                  {isAr ? "استكشف" : "Explore"}
                </span>
                <ChevronRight className={cn(
                  "w-3 h-3 transition-transform group-active:translate-x-1",
                  dir === "rtl" ? "rotate-180 group-active:-translate-x-1" : "",
                  i % 2 === 0 ? "text-primary" : "text-secondary"
                )} />
              </div>

              <div className={cn(
                "w-1.5 h-1.5 rounded-full animate-pulse",
                i % 2 === 0 ? "bg-primary shadow-[0_0_10px_rgba(0,255,255,0.8)]" : "bg-secondary shadow-[0_0_10px_rgba(255,0,127,0.8)]"
              )} />
            </div>
          </div>
        </div>

        {/* DESKTOP LAYOUT: Full Bento Card Overlay Style */}
        <div className="hidden md:flex relative w-full h-full flex-col justify-end">
          {/* FULL BACKGROUND IMAGE */}
          <img
            src={major.imageUrl}
            alt={major.name}
            loading="lazy"
            className="absolute inset-0 w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/60 to-black/10" />
          <div className={cn("absolute inset-0 opacity-10 mix-blend-overlay", i % 2 === 0 ? "bg-primary" : "bg-secondary")} />

          {/* CONTENT OVERLAY */}
          <div className="relative z-10 flex flex-col justify-start gap-4 w-full h-full p-8 text-start backdrop-blur-[2px] bg-black/10">
            <div>
              <div className={cn(
                "inline-flex items-center justify-center rounded-2xl mb-4 border transition-all duration-700 group-hover:scale-110",
                (i === 0 || i === 1) ? "w-20 h-20" : "w-16 h-16",
                i % 2 === 0 ? "bg-primary/20 border-primary/40 text-primary" : "bg-secondary/20 border-secondary/40 text-secondary"
              )}>
                <Icon className={cn((i === 0 || i === 1) ? "w-10 h-10" : "w-8 h-8")} />
              </div>
              <h3 className="text-card-title font-black text-white mb-2 tracking-tight leading-tight break-words drop-shadow-2xl">
                {isAr ? major.nameAr : major.name}
              </h3>
              <p className="text-white/90 text-sm md:text-lg font-bold line-clamp-3 md:line-clamp-6 leading-relaxed max-w-lg mb-2 tracking-wide opacity-95 drop-shadow-md">
                {isAr ? major.descriptionAr : major.description}
              </p>
            </div>

            <div className="flex items-center justify-between pt-6 border-t border-white/20 mt-auto">
              <div className="flex items-center gap-4">
                <span className={cn("text-xs font-black uppercase tracking-[0.2em]", i % 2 === 0 ? "text-primary" : "text-secondary")}>
                  {isAr ? "استكشف التخصص" : "Explore Major"}
                </span>
                <ChevronRight className={cn("w-5 h-5 transition-transform group-hover:translate-x-1", dir === "rtl" ? "rotate-180 group-hover:-translate-x-1" : "", i % 2 === 0 ? "text-primary" : "text-secondary")} />
              </div>
            </div>
          </div>
        </div>

        {/* Admin Edit Button */}
        {isAdmin && (
          <div className="absolute top-6 end-6 z-30" onClick={e => e.stopPropagation()}>
            <button
              onClick={() => navigate(`/admin?tab=majors&openModal=true&id=${major.id}`)}
              className="p-3 rounded-xl bg-black/40 hover:bg-primary/20 text-white/60 hover:text-primary transition-all border border-white/10 backdrop-blur-md"
            >
              <Edit className="w-5 h-5" />
            </button>
          </div>
        )}
      </m.button>
    </m.div>
  );
});

MajorCard.displayName = "MajorCard";

export default function Majors() {
  const { lang, dir } = usePreferences();
  const { user } = useAuth();
  const navigate = useNavigate();
  const isAr = lang === "ar";
  const isAdmin = isUserAdmin(user?.email);

  return (
    <m.div
      dir={dir}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="min-h-screen pb-32 bg-background overflow-x-hidden"
    >
      <div className="max-w-[1440px] mx-auto px-4 md:px-12 pt-24">
        <PageHeader
          title={isAr ? "دليل التخصصات الهندسية" : "Engineering Majors Guide"}
          subtitle={isAr ? "اكتشف خريطة طريقك الأكاديمية مع مرشد في كلية الهندسة" : "Explore your academic roadmaps with Murshid at FET"}
          icon={<GraduationCap className="h-8 w-8 md:h-10 md:w-10 text-primary animate-pulse" />}
          className="mb-10 text-2xl md:text-section-title"
        />

        <m.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 md:grid-cols-12 gap-6 mt-6"
        >
          {majorsData.map((major, i) => (
            <MajorCard 
              key={major.id}
              major={major}
              i={i}
              isAr={isAr}
              isAdmin={isAdmin}
              navigate={navigate}
              dir={dir}
            />
          ))}
        </m.div>
      </div>
    </m.div>
  );
}
