import React, { useState, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { m, AnimatePresence, type Variants } from "framer-motion";
import {
  ArrowLeft, Download, Briefcase, DollarSign, BookOpen,
  GraduationCap, Sparkles, ChevronRight,
  BookMarked, Clock
} from "lucide-react";
import CourseCard from "@/components/CourseCard";
import { getMajorById, majorCurriculum } from "@/data/majorsData";
import { allMaterials, type Course } from "@/data/mockData";
import { usePreferences } from "@/contexts/PreferencesContext";
import { cn } from "@/lib/utils";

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
      className="w-8 h-8 rounded-lg flex items-center justify-center text-white shadow-lg"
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
    <m.div
      dir={dir}
      initial="hidden"
      animate="visible"
      variants={pageVariants}
      className="min-h-screen bg-background text-foreground overflow-x-hidden pb-28"
      style={{ 
        willChange: "transform, opacity", 
        fontFamily: "'Cairo', 'Tajawal', 'Inter', sans-serif",
        // Custom scrollbar based on major accent
        "--major-accent": major.accentColor 
      } as any}
    >
      {/* ── Immersive Ambient Background ── */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
        <div 
          className="absolute -top-[10%] left-1/2 -translate-x-1/2 w-[120%] h-[60%] rounded-full blur-[180px] opacity-[0.15] transition-all duration-1000"
          style={{ background: `radial-gradient(circle, ${major.accentColor} 0%, transparent 70%)` }}
        />
        <div className="absolute bottom-0 right-0 w-[600px] h-[600px] rounded-full blur-[200px] opacity-[0.08] bg-blue-500/20" />
      </div>

      {/* ── Cinematic Hero ── */}
      <div className="relative z-10 h-[400px] md:h-[650px] overflow-hidden">
        <m.img
          initial={{ scale: 1.1 }}
          animate={{ scale: 1 }}
          transition={{ duration: 1.5, ease: "easeOut" }}
          src={major?.imageUrl}
          alt={isAr ? major?.nameAr : major?.name}
          className="w-full h-full object-cover"
        />
        
        {/* Layered Overlays for Depth */}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent" />
        <div className="absolute inset-0 bg-black/20 backdrop-brightness-75" />
        <div
          className={cn("absolute inset-0 bg-gradient-to-br opacity-30 mix-blend-overlay", major.color)}
        />
        
        {/* Navigation & Branding */}
        <div className="absolute top-0 left-0 right-0 p-6 md:p-10 flex items-center justify-between z-20">
          <m.button
            whileHover={{ x: dir === "rtl" ? 5 : -5 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => navigate(-1)}
            className="flex items-center gap-3 px-6 py-3 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-2xl text-white font-black hover:bg-white/10 transition-all shadow-2xl"
          >
            <ArrowLeft className={cn("h-5 w-5", dir === "rtl" ? "rotate-180" : "")} />
            <span className="hidden sm:inline">{isAr ? "العودة للتخصصات" : "Back to Majors"}</span>
          </m.button>

          <div className="flex items-center gap-4 px-5 py-2.5 rounded-2xl bg-black/40 backdrop-blur-2xl border border-white/10">
            <div className="h-2 w-2 rounded-full animate-pulse" style={{ backgroundColor: major.accentColor }} />
            <span className="text-[10px] md:text-xs font-black tracking-[0.3em] uppercase text-white/80">
              {isAr ? "جامعة البلقاء التطبيقية" : "AL-BALQA' APPLIED UNIVERSITY"}
            </span>
          </div>
        </div>

        {/* Hero Text */}
        <div className="absolute bottom-0 left-0 right-0 px-6 md:px-16 pb-12 md:pb-20">
          <div className="max-w-6xl mx-auto">
            <m.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <div className="flex items-center gap-4 mb-6">
                <div className="h-[3px] w-16 rounded-full" style={{ backgroundColor: major.accentColor }} />
                <span className="text-xs md:text-sm font-black uppercase tracking-[0.4em] text-white/60">
                  {isAr ? "كلية الهندسة التكنولوجية" : "Faculty of Engineering Tech"}
                </span>
              </div>
              
              <h1 className="text-4xl md:text-6xl lg:text-8xl font-black tracking-tighter leading-[0.9] mb-6 text-white drop-shadow-2xl">
                {isAr ? major.nameAr : major.name}
              </h1>
              
              <p className="text-white/80 text-base md:text-2xl font-medium max-w-3xl leading-relaxed text-balance">
                {isAr ? major.descriptionAr : major.description}
              </p>
            </m.div>
          </div>
        </div>
      </div>

      {/* ── Themed Content Area ── */}
      <div className="relative z-10 max-w-6xl mx-auto px-6 md:px-12 mt-16 space-y-20">
        
        {/* ── Detailed Overview ── */}
        <m.section variants={fadeUp} className="relative">
          <SectionLabel
            icon={<BookOpen className="h-5 w-5" />}
            label={isAr ? "نظرة عامة على التخصص" : "Specialization Overview"}
            color={major.accentColor}
          />
          <div className="mt-6 p-8 md:p-12 rounded-[2.5rem] bg-white/5 border border-white/10 backdrop-blur-3xl shadow-2xl relative overflow-hidden group">
            <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full blur-[100px] opacity-10 group-hover:opacity-20 transition-opacity" style={{ background: major.accentColor }} />
            <p className="text-white/70 text-base md:text-xl leading-[1.8] md:leading-[2.2] font-medium text-balance relative z-10">
              {isAr ? major.longDescriptionAr : major.longDescription}
            </p>
          </div>
        </m.section>

        {/* ── Dynamic Year & Semester Curriculum ── */}
        <m.section variants={fadeUp} className="relative">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-8 mb-10">
            <SectionLabel
              icon={<BookMarked className="h-5 w-5" />}
              label={isAr ? "الخطة الدراسية والمواد" : "Curriculum & Courses"}
              color={major.accentColor}
            />
            
            <div className="flex flex-wrap gap-2 p-2 rounded-2xl bg-white/5 border border-white/10 backdrop-blur-xl">
              {curriculum.map((yr) => (
                <button
                  key={yr.year}
                  onClick={() => handleYearChange(yr.year)}
                  className={cn(
                    "px-6 py-3 rounded-xl text-xs md:text-sm font-black transition-all relative overflow-hidden group",
                    activeYear === yr.year
                      ? "text-white shadow-xl"
                      : "text-white/40 hover:text-white/80"
                  )}
                  style={activeYear === yr.year ? { backgroundColor: major.accentColor } : {}}
                >
                  {isAr ? `السنة ${yr.year}` : `Year ${yr.year}`}
                  {activeYear === yr.year && (
                    <m.div layoutId="activeYear" className="absolute inset-0 bg-white/20 mix-blend-overlay" />
                  )}
                </button>
              ))}
            </div>
          </div>

          {curriculum.length > 0 ? (
            <div className="space-y-10">
              {/* Specialized Semester Selector */}
              <div className="flex gap-4">
                {[1, 2].map((sem) => (
                  <button
                    key={sem}
                    onClick={() => setActiveSemester(sem as 1 | 2)}
                    className={cn(
                      "flex-1 py-6 rounded-3xl border-2 font-black text-lg transition-all duration-500 relative overflow-hidden group shadow-lg",
                      activeSemester === sem
                        ? "border-transparent text-white"
                        : "border-white/10 text-white/30 hover:border-white/30"
                    )}
                    style={activeSemester === sem ? { backgroundColor: major.accentColor } : {}}
                  >
                    <span className="relative z-10">{isAr ? `الفصل الدراسي ${sem === 1 ? 'الأول' : 'الثاني'}` : `Semester ${sem}`}</span>
                    {activeSemester === sem && (
                      <m.div layoutId="activeSem" className="absolute inset-0 bg-gradient-to-br from-white/20 to-transparent" />
                    )}
                  </button>
                ))}
              </div>

              {/* Course Grid with Themed Cards */}
              <AnimatePresence mode="wait">
                <m.div
                  key={`${activeYear}-${activeSemester}`}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  transition={{ duration: 0.5, ease: "circOut" }}
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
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
                </m.div>
              </AnimatePresence>
            </div>
          ) : (
            <div className="py-24 flex flex-col items-center justify-center text-center px-8 bg-white/5 rounded-[3rem] border-2 border-dashed border-white/10 backdrop-blur-2xl">
              <Clock className="h-16 w-16 text-white/20 mb-6 animate-pulse" />
              <p className="text-white/40 text-xl font-black">
                {isAr ? "قيد التجهيز: سيتم إضافة الخطة الدراسية قريباً" : "Under Construction: Curriculum coming soon."}
              </p>
            </div>
          )}
        </m.section>

        {/* ── Career & Market Insights ── */}
        <m.section variants={fadeUp} className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="cyber-card p-10 relative group overflow-hidden border-white/10">
            <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full blur-[80px] opacity-20 group-hover:opacity-40 transition-opacity" style={{ background: major.accentColor }} />
            <SectionLabel
              icon={<Briefcase className="h-5 w-5" />}
              label={isAr ? "مجالات العمل" : "Career Pathways"}
              color={major.accentColor}
            />
            <div className="mt-6 flex flex-wrap gap-3">
              {major.careerFieldsAr.map((field, idx) => (
                <span key={idx} className="px-5 py-2.5 rounded-xl bg-white/5 border border-white/10 text-white/80 font-bold text-sm hover:bg-white/10 transition-all">
                  {field}
                </span>
              ))}
            </div>
          </div>

          <div className="cyber-card p-10 relative group overflow-hidden border-white/10">
            <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full blur-[80px] opacity-20 group-hover:opacity-40 transition-opacity bg-emerald-500/30" />
            <SectionLabel
              icon={<DollarSign className="h-5 w-5" />}
              label={isAr ? "الرواتب والسوق" : "Market & Salary"}
              color="#10b981"
            />
            <div className="mt-8 space-y-6">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-white/40 block mb-2">{isAr ? "الراتب المتوقع" : "EXPECTED SALARY"}</span>
                <div className="text-2xl md:text-3xl font-black text-white text-glow">{isAr ? major.expectedSalaryAr : major.expectedSalary}</div>
              </div>
              <div className="pt-6 border-t border-white/5 flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-black uppercase tracking-widest text-white/40 block mb-1">{isAr ? "سعر الساعة (تنافسي)" : "CREDIT HOUR (COMP.)"}</span>
                  <div className="text-xl font-black text-primary">{major.hourPriceCompetitive} JOD</div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-black uppercase tracking-widest text-white/40 block mb-1">{isAr ? "سعر الساعة (موازي)" : "CREDIT HOUR (PARAL.)"}</span>
                  <div className="text-xl font-black text-secondary">{major.hourPriceParallel} JOD</div>
                </div>
              </div>
            </div>
          </div>
        </m.section>

        {/* ── Official Study Plan Download ── */}
        <m.section variants={fadeUp}>
           <m.a
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              href={major.studyPlanUrl || "#"}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                "group relative flex flex-col md:flex-row items-center justify-between p-10 md:p-14 rounded-[3rem] border border-white/10 overflow-hidden shadow-2xl transition-all",
                !major.studyPlanUrl && "opacity-50 cursor-not-allowed grayscale"
              )}
              style={{ background: `linear-gradient(135deg, ${major.accentColor}20 0%, transparent 100%)` }}
            >
              <div className="absolute inset-0 bg-white/5 backdrop-blur-3xl" />
              <div className="flex items-center gap-8 relative z-10">
                <div className="w-20 h-20 rounded-full flex items-center justify-center shrink-0 shadow-2xl transition-transform group-hover:scale-110" style={{ backgroundColor: major.accentColor }}>
                  <Download className="h-8 w-8 text-white" strokeWidth={3} />
                </div>
                <div className="text-center md:text-start">
                  <h3 className="text-2xl md:text-4xl font-black text-white mb-2">{isAr ? "تحميل الخطة الدراسية الرسمية" : "Download Official Study Plan"}</h3>
                  <p className="text-white/60 font-bold">{isAr ? "تحميل نسخة PDF المعتمدة من الجامعة" : "Get the official University-approved PDF curriculum"}</p>
                </div>
              </div>
              <ChevronRight className="h-10 w-10 text-white/20 group-hover:text-white/80 group-hover:translate-x-3 transition-all hidden md:block" />
            </m.a>
        </m.section>

      </div>
    </m.div>
  );
}
