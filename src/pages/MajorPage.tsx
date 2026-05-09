import React, { useState, useMemo, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence, type Variants } from "framer-motion";
import {
  ArrowLeft, Download, Briefcase, DollarSign, BookOpen,
  GraduationCap, Sparkles, ChevronRight,
  BookMarked, Clock, LayoutGrid, CheckCircle2, TrendingUp
} from "lucide-react";
import CourseCard from "@/components/CourseCard";
import { getMajorById, majorCurriculum } from "@/data/majorsData";
import { allMaterials, type Course } from "@/data/mockData";
import { usePreferences } from "@/contexts/PreferencesContext";
import { cn } from "@/lib/utils";
import AdSpace from "@/components/AdSpace";

// ─── Animation Variants ───────────────────────────────────────
const pageVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.1, delayChildren: 0.1 } },
};

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 28 },
  visible: {
    opacity: 1, y: 0,
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] as const },
  },
};

const SectionLabel = ({ icon, label, color }: { icon: React.ReactNode; label: string; color: string }) => (
  <div className="flex items-center gap-2.5 mb-5">
    <div 
      className="w-8 h-8 rounded-lg flex items-center justify-center text-white shadow-lg shrink-0"
      style={{ background: color }}
    >
      {icon}
    </div>
    <h3 className="text-sm md:text-base font-black tracking-tight text-foreground uppercase opacity-80">
      {label}
    </h3>
  </div>
);

export default function MajorPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { lang, dir, t } = usePreferences();
  if (!id) return null;
  const isAr = lang === "ar";

  const [activeYear, setActiveYear] = useState(1);
  const [activeSemester, setActiveSemester] = useState<1 | 2>(1);

  const major = getMajorById(id ?? "");
  const curriculum = majorCurriculum[id ?? ""] ?? [];

  // Map course IDs to actual course objects
  const activeCourses = useMemo<Course[]>(() => {
    const yearData = curriculum.find((yr) => yr.year === activeYear);
    if (!yearData) return [];
    const semesterData = yearData.semesters.find((s) => s.semester === activeSemester);
    if (!semesterData) return [];
    
    return semesterData.courseIds.map(cid => 
      allMaterials.find(m => m.id === cid)
    ).filter((c): c is Course => !!c);
  }, [curriculum, activeYear, activeSemester]);

  const handleYearChange = (year: number) => {
    setActiveYear(year);
    setActiveSemester(1);
  };

  if (!major) {
    return (
      <div className='bg-background h-screen flex flex-col items-center justify-center text-foreground transition-colors duration-500'>
        <GraduationCap className="h-20 w-20 text-slate-800 mb-6 animate-pulse" />
        <h2 className="text-2xl font-black mb-4">Loading or Data not found...</h2>
        <button
          onClick={() => navigate(-1)}
          className="px-8 py-3 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all font-bold"
        >
          {t.common.back}
        </button>
      </div>
    );
  }

  return (
    <motion.div
      dir={dir}
      initial="hidden"
      animate="visible"
      variants={pageVariants}
      className="min-h-screen bg-background text-foreground overflow-x-hidden pb-28"
      style={{ willChange: "transform, opacity", fontFamily: "'Cairo', 'Tajawal', 'Inter', sans-serif" }}
    >
      {/* ── Global ambient glows ── */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div 
          className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[500px] rounded-full blur-[160px] opacity-[0.12] hidden md:block"
          style={{ background: major.accentColor }}
        />
        <div className="absolute bottom-0 right-0 w-[600px] h-[600px] rounded-full blur-[180px] opacity-[0.06] bg-blue-500 hidden md:block" />
        <div className="absolute top-1/2 left-0 w-[400px] h-[400px] rounded-full blur-[160px] opacity-[0.05] bg-emerald-400 hidden md:block" />
      </div>

      {/* ── Hero ── */}
      <div className="relative z-10 h-[320px] md:h-[560px] overflow-hidden">
        <img
          src={major?.imageUrl}
          alt={isAr ? major?.nameAr : major?.name}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/70 to-slate-950/20 dark:from-black dark:via-black/80 dark:to-transparent" />
        <div
          className={cn("absolute inset-0 bg-gradient-to-br opacity-25 mix-blend-overlay", major.color)}
        />
        
        {/* Back button */}
        <motion.button
          initial={{ opacity: 0, x: dir === "rtl" ? 16 : -16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.4 }}
          onClick={() => navigate(-1)}
          className="absolute top-6 ltr:left-6 rtl:right-6 z-20 flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/10 border border-white/20 backdrop-blur-xl text-white font-bold hover:bg-white/20 transition-all active:scale-95 shadow-xl"
        >
          <ArrowLeft className={cn("h-4 w-4", dir === "rtl" ? "rotate-180" : "")} />
          {isAr ? "العودة" : "Back"}
        </motion.button>

        {/* Hero content */}
        <div className="absolute bottom-0 left-0 right-0 px-5 md:px-12 pb-6 md:pb-10">
          <div className="max-w-5xl mx-auto">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 backdrop-blur-xl mb-3 md:mb-5">
              <Sparkles className="h-3 w-3 md:h-3.5 md:w-3.5" style={{ color: major.accentColor }} />
              <span className="text-[9px] md:text-[11px] font-black tracking-[0.2em] uppercase text-white/70">
                {isAr ? "جامعة البلقاء التطبيقية" : "Al-Balqa' Applied University"}
              </span>
            </div>
            <h1 className="text-3xl md:text-6xl lg:text-7xl font-black tracking-tighter leading-[1.05] mb-2 md:mb-4 text-white font-['Cairo']">
              {isAr ? major.nameAr : major.name}
            </h1>
            <p className="text-white/90 text-base md:text-2xl font-bold max-w-3xl leading-relaxed drop-shadow-lg">
              {isAr ? major.descriptionAr : major.description}
            </p>
          </div>
        </div>
      </div>

      {/* ── Content ── */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 md:px-8 mt-12 flex flex-col lg:flex-row gap-8">
        
        {/* Main Content Area */}
        <div className="flex-1 space-y-12">
          
          {/* ── About ── */}
          <motion.section variants={fadeUp}>
            <SectionLabel
              icon={<BookOpen className="h-4 w-4" />}
              label={isAr ? "عن التخصص" : "About the Major"}
              color={major.accentColor}
            />
            <div className="mt-3 md:mt-4 p-5 md:p-9 rounded-2xl md:rounded-3xl bg-card border border-border backdrop-blur-2xl shadow-sm">
              <p className="text-muted-foreground text-base md:text-xl leading-[1.8] md:leading-[2.2] font-bold">
                {isAr ? major.longDescriptionAr : major.longDescription}
              </p>
            </div>
          </motion.section>

          {/* ── Market & Salary ── */}
          <motion.section variants={fadeUp}>
            <SectionLabel
              icon={<DollarSign className="h-4 w-4" />}
              label={isAr ? "السوق والرواتب" : "Market & Salary"}
              color={major.accentColor}
            />
            <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Price card */}
              <div className="relative overflow-hidden p-7 rounded-3xl bg-white dark:bg-white/[0.03] border border-slate-200 dark:border-white/[0.08] backdrop-blur-2xl shadow-sm dark:shadow-none isolation-isolate">
                <div className="absolute -top-8 -right-8 w-32 h-32 rounded-full blur-2xl opacity-30 pointer-events-none" style={{ background: major.accentColor }} />
                <div className="relative">
                  <div className="inline-flex items-center justify-center w-11 h-11 rounded-2xl mb-4" style={{ background: `${major.accentColor}20`, color: major.accentColor }}>
                    <DollarSign className="h-5 w-5" />
                  </div>
                  <div className="text-[10px] font-black uppercase tracking-[0.22em] text-muted-foreground mb-4">
                    {isAr ? "سعر الساعة المعتمدة" : "Credit Hour Price"}
                  </div>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        <span className="text-xs font-bold text-slate-400">{isAr ? "التنافسي" : "Competitive"}</span>
                      </div>
                      <div className="px-3 py-1 rounded-lg bg-emerald-400/10 border border-emerald-400/20">
                        <span className="text-lg font-black text-emerald-400 tabular-nums">{major.hourPriceCompetitive}</span>
                        <span className="text-[10px] font-bold text-emerald-400/70 ltr:ml-1 rtl:mr-1">{isAr ? "د.أ" : "JOD"}</span>
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                        <span className="text-xs font-bold text-slate-400">{isAr ? "الموازي" : "Parallel"}</span>
                      </div>
                      <div className="px-3 py-1 rounded-lg bg-amber-400/10 border border-amber-400/20">
                        <span className="text-lg font-black text-amber-400 tabular-nums">{major.hourPriceParallel}</span>
                        <span className="text-[10px] font-bold text-amber-400/70 ltr:ml-1 rtl:mr-1">{isAr ? "د.أ" : "JOD"}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Salary card */}
              <div className="relative overflow-hidden p-7 rounded-3xl bg-white dark:bg-white/[0.03] border border-slate-200 dark:border-white/[0.08] backdrop-blur-2xl shadow-sm dark:shadow-none isolation-isolate">
                <div className="absolute -top-8 -right-8 w-32 h-32 rounded-full blur-2xl opacity-20 bg-emerald-400 pointer-events-none" />
                <div className="relative">
                  <div className="inline-flex items-center justify-center w-11 h-11 rounded-2xl mb-4 bg-emerald-400/15 text-emerald-400">
                    <Briefcase className="h-5 w-5" />
                  </div>
                  <div className="text-[10px] font-black uppercase tracking-[0.22em] text-muted-foreground mb-2">
                    {isAr ? "الراتب المتوقع" : "Expected Salary"}
                  </div>
                  <div className="text-xl font-black text-foreground leading-snug">{isAr ? major.expectedSalaryAr : major.expectedSalary}</div>
                </div>
              </div>
            </div>
          </motion.section>

          {/* ── Curriculum ── */}
          <motion.section variants={fadeUp}>
            <SectionLabel
              icon={<BookMarked className="h-4 w-4" />}
              label={isAr ? "الخطة الدراسية" : "Curriculum Plan"}
              color={major.accentColor}
            />
            
            {curriculum.length > 0 ? (
              <div className="mt-6">
                {/* Year Selector */}
                <div className="flex flex-wrap gap-2 mb-6 p-1.5 rounded-2xl bg-slate-100/50 dark:bg-white/[0.04] border border-slate-200/50 dark:border-white/[0.08]">
                  {curriculum.map((yr) => (
                    <button
                      key={yr.year}
                      onClick={() => handleYearChange(yr.year)}
                      className={cn(
                        "px-6 py-2.5 rounded-xl text-sm font-black transition-all",
                        activeYear === yr.year
                          ? "bg-white dark:bg-white/10 text-foreground shadow-lg"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {isAr ? `السنة ${yr.year}` : `Year ${yr.year}`}
                    </button>
                  ))}
                </div>

                {/* Semester Selector */}
                <div className="flex gap-3 mb-8">
                  {[1, 2].map((sem) => (
                    <button
                      key={sem}
                      onClick={() => setActiveSemester(sem as 1 | 2)}
                      className={cn(
                        "flex-1 py-4 rounded-2xl border-2 font-black transition-all",
                        activeSemester === sem
                          ? "bg-foreground text-background border-foreground shadow-lg shadow-foreground/10"
                          : "border-border text-muted-foreground hover:border-muted-foreground/30 bg-card/50"
                      )}
                    >
                      {isAr ? `الفصل ${sem}` : `Semester ${sem}`}
                    </button>
                  ))}
                </div>

                {/* Courses Grid */}
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`${activeYear}-${activeSemester}`}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.3 }}
                    className="grid grid-cols-1 sm:grid-cols-2 gap-4"
                  >
                    {activeCourses.map((course, idx) => (
                        <CourseCard
                          key={course.id}
                          course={course}
                          index={idx}
                          accentColor={major.accentColor}
                          onClick={() => navigate(`/materials/${course.id}`)}
                        />
                      ))}
                  </motion.div>
                </AnimatePresence>
              </div>
            ) : (
              <div className="py-20 flex flex-col items-center justify-center text-center px-6 bg-slate-100 dark:bg-white/[0.02] rounded-3xl border border-dashed border-border">
                <Clock className="h-12 w-12 text-muted-foreground/30 mb-4" />
                <p className="text-muted-foreground font-medium">
                  {isAr ? "سيتم إضافة الخطة الدراسية قريباً" : "Curriculum plan will be added soon."}
                </p>
              </div>
            )}
          </motion.section>

          {/* ── Career Opportunities ── */}
          <motion.section variants={fadeUp}>
            <SectionLabel
              icon={<TrendingUp className="h-4 w-4" />}
              label={isAr ? "مجالات العمل" : "Career Opportunities"}
              color={major.accentColor}
            />
            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {(major.careerFieldsAr || []).map((field, idx) => (
                <div 
                  key={idx}
                  className="flex items-center gap-4 p-5 rounded-2xl bg-card border border-border hover:border-accent/30 transition-all group"
                >
                  <div className="w-10 h-10 rounded-full bg-accent/10 flex items-center justify-center text-accent group-hover:scale-110 transition-transform">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <span className="font-bold text-foreground/90">{field}</span>
                </div>
              ))}
            </div>
          </motion.section>

          {/* ── Download CTA ── */}
          <motion.section variants={fadeUp}>
            <SectionLabel
              icon={<Download className="h-4 w-4" />}
              label={isAr ? "الخطة الرسمية" : "Official PDF"}
              color={major.accentColor}
            />
            <div className="mt-4">
              {major.studyPlanUrl ? (
                <a
                  href={major.studyPlanUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group relative flex items-center justify-between p-6 md:p-10 rounded-[2.5rem] bg-gradient-to-br from-slate-900 to-slate-800 dark:from-slate-800 dark:to-slate-900 border border-white/10 shadow-2xl overflow-hidden transition-all hover:scale-[1.01] active:scale-[0.99]"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/10 to-white/0 translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-700 ease-in-out pointer-events-none" />
                  <div className="flex items-center gap-5 relative z-10">
                    <div className="w-14 h-14 rounded-full bg-white/20 flex items-center justify-center shrink-0 shadow-inner">
                      <Download className="h-6 w-6 text-white" strokeWidth={2.5} />
                    </div>
                    <div className="text-start">
                      <div className="text-xs font-black text-white/70 tracking-[0.18em] uppercase mb-1">
                        {isAr ? "تحميل مباشر — PDF رسمي" : "Direct Download — Official PDF"}
                      </div>
                      <div className="text-xl md:text-2xl font-black text-white">
                        {isAr ? "تحميل الخطة الدراسية" : "Download Study Plan"}
                      </div>
                    </div>
                  </div>
                  <ChevronRight className="h-6 w-6 text-white/40 group-hover:text-white/80 group-hover:translate-x-1 transition-all" />
                </a>
              ) : (
                <div className="flex items-center gap-5 px-8 py-6 rounded-full bg-white dark:bg-white/[0.03] border border-dashed border-slate-200 dark:border-white/[0.10] shadow-sm dark:shadow-none">
                  <Download className="h-8 w-8 text-slate-400 dark:text-slate-600 shrink-0" />
                  <div className="text-muted-foreground font-medium text-sm md:text-base">
                    {isAr ? "الخطة الدراسية غير متاحة حالياً" : "Official study plan is currently unavailable for this major."}
                  </div>
                </div>
              )}
            </div>
          </motion.section>

        </div>

        {/* Sidebar Area */}
        <aside className="lg:w-80 shrink-0 space-y-8">
          <motion.div variants={fadeUp} className="sticky top-28">
            <SectionLabel
              icon={<Sparkles className="h-4 w-4" />}
              label={isAr ? "مساحة إعلانية" : "Sponsored Content"}
              color={major.accentColor}
            />
            <AdSpace placement="majors_sidebar" className="py-0" />
            
            {/* Quick Links / Navigation in Sidebar */}
            <div className="mt-8 p-6 rounded-3xl bg-surface border border-border space-y-4">
              <h4 className="font-black text-sm uppercase tracking-widest text-muted-foreground mb-4">
                {isAr ? "روابط سريعة" : "Quick Navigation"}
              </h4>
              <button 
                onClick={() => navigate('/majors')}
                className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-accent/10 text-foreground transition-all group"
              >
                <div className="flex items-center gap-3">
                  <LayoutGrid className="w-4 h-4 text-accent" />
                  <span className="font-bold text-sm">{isAr ? "جميع التخصصات" : "All Majors"}</span>
                </div>
                <ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
              </button>
              <button 
                onClick={() => navigate('/vault')}
                className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-accent/10 text-foreground transition-all group"
              >
                <div className="flex items-center gap-3">
                  <BookOpen className="w-4 h-4 text-accent" />
                  <span className="font-bold text-sm">{isAr ? "خزانة المواد" : "Resource Vault"}</span>
                </div>
                <ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity" />
              </button>
            </div>
          </motion.div>
        </aside>

      </div>
    </motion.div>
  );
}
