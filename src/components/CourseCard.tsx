import { memo, forwardRef } from "react";
import { m } from "framer-motion";
import { BookOpen, FileText, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { usePreferences } from "@/contexts/PreferencesContext";
import { type Course, resourcesByCourse } from "@/data/mockData";
import { PAGE_IMPORTS, prefetchPage } from "@/lib/prefetch";

interface CourseCardProps {
  course: Course;
  onClick: () => void;
  accentColor?: string;
  index?: number;
  icon?: React.ReactNode;
}

const CourseCard = memo(forwardRef<HTMLButtonElement, CourseCardProps>(
  ({ course, onClick, accentColor = "#00ffff", index = 0, icon }, ref) => {
    const { lang, dir } = usePreferences();
    const isAr = lang === "ar";

    if (!course) return null;

    return (
      <m.button
        ref={ref}
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: index * 0.05, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        whileHover={{ y: -8 }}
        whileTap={{ scale: 0.98 }}
        onClick={onClick}
        onMouseEnter={() => prefetchPage(PAGE_IMPORTS.VaultDetail)}
        className="cyber-card group relative text-start p-6 md:p-8 flex flex-col h-full border-primary/20 overflow-hidden"
      >
        {/* Animated Background Glow */}
        <div 
          className="absolute inset-0 opacity-0 group-hover:opacity-10 transition-opacity duration-700 pointer-events-none"
          style={{ background: `radial-gradient(circle at var(--mouse-x, 50%) var(--mouse-y, 50%), ${accentColor}, transparent 70%)` }}
        />

        <div className="relative z-10 flex items-start justify-between gap-4 mb-6">
          <div className="flex-1 min-w-0">
            <div className="h-[2px] w-12 rounded-full mb-3" style={{ backgroundColor: accentColor }} />
            <div className="text-[10px] md:text-[11px] font-black tracking-[0.2em] uppercase opacity-60 mb-2 font-mono">
              {course?.code || "COURSE"}
            </div>
            <h3 className="text-xl md:text-2xl font-black text-white leading-tight group-hover:text-glow transition-all tracking-tight">
              {isAr ? (course?.nameAr || "مادة غير معرفة") : (course?.name || "Unknown Course")}
            </h3>
          </div>
          <div 
            className="h-14 w-14 rounded-2xl flex items-center justify-center shrink-0 border border-white/10 glass-surface group-hover:scale-110 transition-all duration-500 shadow-lg shadow-black/20"
            style={{ color: accentColor }}
          >
            {icon || <BookOpen className="h-6 w-6" />}
          </div>
        </div>

        <div className="mt-auto pt-6 border-t border-white/5 flex flex-col gap-4 relative z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span
                className="inline-flex items-center gap-1.5 text-[10px] md:text-xs font-black px-3 py-1.5 rounded-lg border"
                style={{ backgroundColor: `${accentColor}10`, borderColor: `${accentColor}30`, color: accentColor }}
              >
                <FileText className="h-3.5 w-3.5" />
                {isAr ? "المصادر التعليمية" : "Learning Resources"}
              </span>
              <span className="text-[10px] md:text-xs text-muted-foreground font-black uppercase tracking-wider">
                {course?.hours || 0} {isAr ? "ساعات" : "hrs"}
              </span>
            </div>
            
            <div className="w-9 h-9 rounded-full bg-white/5 flex items-center justify-center text-white/40 group-hover:bg-primary group-hover:text-white transition-all duration-500">
              <ChevronRight className={cn("h-5 w-5", dir === "rtl" && "rotate-180")} />
            </div>
          </div>
          
          {course?.instructors && course.instructors.length > 0 && (
            <div className="flex flex-wrap gap-1.5 opacity-60 group-hover:opacity-100 transition-opacity">
              <span className="text-[9px] font-bold text-muted-foreground">
                {isAr ? "المدرسين:" : "Instructors:"}
              </span>
              <span className="text-[9px] font-black text-white/80">
                {course.instructors.join(" • ")}
              </span>
            </div>
          )}
        </div>
      </m.button>
    );
  }
));

CourseCard.displayName = "CourseCard";

export default CourseCard;
