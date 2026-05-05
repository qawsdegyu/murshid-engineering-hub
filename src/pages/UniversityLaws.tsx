import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { 
  Gavel, Search, BookOpen, GraduationCap, 
  FileText, Copy, Check, Download, 
  ChevronRight, Library, Info
} from "lucide-react";
import PageHeader from "@/components/PageHeader";
import { Input } from "@/components/ui/input";
import { 
  Accordion, 
  AccordionContent, 
  AccordionItem, 
  AccordionTrigger 
} from "@/components/ui/accordion";
import { usePreferences } from "@/contexts/PreferencesContext";
import { universityLaws } from "@/data/universityLaws";
import { toast } from "sonner";

export default function UniversityLaws() {
  const { lang, t } = usePreferences();
  const [searchQuery, setSearchQuery] = useState("");
  const [copied, setCopied] = useState(false);

  const filteredLaws = useMemo(() => {
    if (!searchQuery) return universityLaws;

    return universityLaws.map(section => ({
      ...section,
      questions: section.questions.filter(q => 
        q.question.includes(searchQuery) || q.answer.includes(searchQuery)
      )
    })).filter(section => section.questions.length > 0);
  }, [searchQuery]);

  const copyToClipboard = () => {
    const text = universityLaws.map(section => 
      `◆ ${section.title}\n\n` + 
      section.questions.map(q => `س: ${q.question}\n✅ ${q.answer}`).join('\n\n')
    ).join('\n\n' + '─'.repeat(30) + '\n\n');

    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success(lang === 'ar' ? 'تم نسخ بنك الأسئلة للمحفظة' : 'Q&A bank copied to clipboard');
    setTimeout(() => setCopied(false), 2000);
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0 }
  };

  return (
    <div className="relative min-h-screen overflow-y-auto pb-20 pt-32 md:pt-44 px-4 md:px-8 lg:px-12 max-w-7xl mx-auto">
      <PageHeader
        title={lang === 'ar' ? 'قانون الجامعات الأردنية' : 'Jordanian Universities Law'}
        subtitle={lang === 'ar' 
          ? 'بنك أسئلة وأجوبة شامل لقانون الجامعات الأردنية رقم (18) لسنة 2018 وتعديلاته، مصمم لمساعدة الطلاب وفهم الأنظمة الأكاديمية.' 
          : 'A comprehensive Q&A bank for the Jordanian Universities Law No. (18) of 2018 and its amendments.'}
        icon={<Gavel className="h-10 w-10 text-accent" />}
        actions={
          <motion.button
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            onClick={copyToClipboard}
            className="flex items-center gap-2 px-4 py-2 bg-surface border border-border rounded-xl text-sm font-bold hover:bg-accent/5 transition-colors"
          >
            {copied ? <Check className="w-4 h-4 text-success" /> : <Copy className="w-4 h-4 text-accent" />}
            {lang === 'ar' ? 'نسخ البيانات' : 'Copy Data'}
          </motion.button>
        }
      />

      {/* Hero Stats/Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-12 mt-8">
        {[
          { 
            icon: <Library className="w-5 h-5 text-blue-500" />, 
            label: lang === 'ar' ? 'رقم القانون' : 'Law Number', 
            value: '18 لسنة 2018' 
          },
          { 
            icon: <Info className="w-5 h-5 text-accent" />, 
            label: lang === 'ar' ? 'آخر تعديل' : 'Last Amendment', 
            value: '2019' 
          },
          { 
            icon: <GraduationCap className="w-5 h-5 text-success" />, 
            label: lang === 'ar' ? 'إجمالي الأسئلة' : 'Total Questions', 
            value: '66 سؤال' 
          }
        ].map((stat, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.1 }}
            className="p-4 rounded-2xl bg-surface/50 border border-border/50 flex items-center gap-4 shadow-sm"
          >
            <div className="w-10 h-10 rounded-xl bg-background border border-border/30 flex items-center justify-center">
              {stat.icon}
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-wider text-muted-foreground opacity-60">
                {stat.label}
              </p>
              <p className="text-sm font-black text-foreground">{stat.value}</p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Search Section */}
      <div className="relative mb-12 group max-w-2xl">
        <div className="absolute inset-y-0 ltr:left-4 rtl:right-4 flex items-center pointer-events-none">
          <Search className="h-5 w-5 text-muted-foreground group-focus-within:text-accent transition-colors" />
        </div>
        <Input
          type="text"
          placeholder={lang === 'ar' ? 'ابحث في نصوص القانون...' : 'Search law articles...'}
          className="ltr:pl-12 rtl:pr-12 h-14 bg-surface/80 border-border shadow-elegant rounded-2xl text-lg font-medium focus:ring-accent/20 transition-all"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* Laws Content */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Navigation Sidebar (Desktop) */}
        <div className="hidden lg:block lg:col-span-3 space-y-2 sticky top-48 self-start">
          <h3 className="text-xs font-black uppercase tracking-widest text-muted-foreground mb-4 px-2">
            {lang === 'ar' ? 'فهرس الأقسام' : 'Sections Menu'}
          </h3>
          {universityLaws.map((section, idx) => (
            <button
              key={idx}
              onClick={() => {
                const el = document.getElementById(`section-${idx}`);
                el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }}
              className="w-full text-start px-4 py-3 rounded-xl hover:bg-surface border border-transparent hover:border-border/50 transition-all group flex items-center gap-3"
            >
              <div className="w-1.5 h-1.5 rounded-full bg-accent/30 group-hover:bg-accent transition-colors" />
              <span className="text-sm font-bold text-foreground/70 group-hover:text-foreground transition-colors truncate">
                {section.title}
              </span>
            </button>
          ))}
        </div>

        {/* Accordion List */}
        <motion.div 
          className="lg:col-span-9 space-y-12"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {filteredLaws.length > 0 ? (
            filteredLaws.map((section, sectionIdx) => (
              <motion.section 
                key={sectionIdx} 
                id={`section-${sectionIdx}`}
                variants={itemVariants}
                className="space-y-6"
              >
                <div className="flex items-center gap-4 mb-2">
                  <div className="h-8 w-1.5 rounded-full bg-accent shadow-[0_0_15px_rgba(var(--accent),0.5)]" />
                  <h2 className="text-xl md:text-2xl font-black text-foreground font-['Cairo']">
                    {section.title}
                  </h2>
                </div>

                <div className="space-y-3">
                  <Accordion type="single" collapsible className="w-full space-y-3">
                    {section.questions.map((q) => (
                      <AccordionItem 
                        key={q.id} 
                        value={q.id}
                        className="border border-border/50 bg-surface/30 rounded-2xl px-4 overflow-hidden hover:border-accent/30 transition-colors duration-300"
                      >
                        <AccordionTrigger className="hover:no-underline py-4 text-start group">
                          <div className="flex items-start gap-4">
                            <span className="flex-shrink-0 w-8 h-8 rounded-lg bg-accent/10 border border-accent/20 flex items-center justify-center text-accent text-xs font-black">
                              {q.id.replace('q', '')}
                            </span>
                            <span className="text-sm md:text-base font-bold text-foreground/90 group-hover:text-foreground leading-relaxed">
                              {q.question}
                            </span>
                          </div>
                        </AccordionTrigger>
                        <AccordionContent className="pb-6 pt-2">
                          <div className="ltr:ml-12 rtl:mr-12 p-4 rounded-xl bg-background/50 border border-border/30 relative overflow-hidden">
                            <div className="absolute top-0 ltr:left-0 rtl:right-0 w-1 h-full bg-success/50" />
                            <p className="text-sm md:text-base text-muted-foreground font-bold leading-relaxed whitespace-pre-wrap">
                              {q.answer}
                            </p>
                          </div>
                        </AccordionContent>
                      </AccordionItem>
                    ))}
                  </Accordion>
                </div>
              </motion.section>
            ))
          ) : (
            <div className="text-center py-20 bg-surface/30 rounded-3xl border border-dashed border-border">
              <Search className="w-12 h-12 text-muted-foreground mx-auto mb-4 opacity-20" />
              <h3 className="text-xl font-black text-foreground/50">
                {lang === 'ar' ? 'لا يوجد نتائج مطابقة للبحث' : 'No matching results found'}
              </h3>
            </div>
          )}
        </motion.div>
      </div>

      {/* Decorative background element */}
      <div className="fixed top-1/4 right-0 -z-10 w-[500px] h-[500px] bg-accent/5 blur-[120px] rounded-full pointer-events-none" />
      <div className="fixed bottom-0 left-0 -z-10 w-[300px] h-[300px] bg-blue-500/5 blur-[100px] rounded-full pointer-events-none" />
    </div>
  );
}
