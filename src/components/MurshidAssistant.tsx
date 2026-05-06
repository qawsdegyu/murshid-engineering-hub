import { useEffect, useState, useRef, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Sparkles, X, Minus, Bot, Lock, Send, User as UserIcon, Trash2 } from "lucide-react";
import { usePreferences } from "@/contexts/PreferencesContext";
import { useAuth } from "@/contexts/AuthContext";
import { performRAG } from "@/services/ai-integration";
import { cn } from "@/lib/utils";

// Dynamically import all markdown files for local search fallback
const markdownFiles = import.meta.glob("../../data/*.md", {
  query: "?raw",
  eager: true,
}) as Record<string, { default: string }>;

const STRINGS = {
  ar: {
    title: "مُساعد مُرشد الذكي",
    open: "افتح مساعد مُرشد",
    close: "إغلاق",
    minimize: "تصغير",
    placeholder: "اسألني عن أي شيء تريده...",
    welcome: "أهلاً بك يا مهندس! أنا مساعد مرشد الذكي، جاهز للإجابة على استفساراتك حول القوانين والمواد وكل ما يخص الجامعة.",
    thinking: "جاري تحليل القوانين عبر الذكاء الاصطناعي...",
    noAnswer: "عذراً، لم أجد إجابة دقيقة في قاعدة البيانات الحالية. هل يمكنك صياغة السؤال بشكل مختلف؟",
    prefix: "بناءً على الأنظمة والقوانين الجامعية، إليك ما وجدته: ",
    ollamaOffline: "النظام يعمل حالياً بالبحث المحلي.",
    suggestions: [
      "أنا المهندس...",
      "موعد براءة الذمة؟",
      "إسقاط المواد؟",
      "الخطة الدراسية"
    ]
  },
  en: {
    title: "Murshid AI Assistant",
    open: "Open Murshid Assistant",
    close: "Close",
    minimize: "Minimize",
    placeholder: "Ask me anything you want...",
    welcome: "Welcome, Engineer! I am Murshid AI, ready to answer your questions about laws, courses, and everything related to the university.",
    thinking: "Analyzing laws via AI...",
    noAnswer: "Sorry, I couldn't find a precise answer in my database. Could you try rephrasing your question?",
    prefix: "Based on university laws and regulations, here is what I found: ",
    ollamaOffline: "System is currently running on local search.",
    suggestions: [
      "When is the clearance deadline?",
      "How to drop courses?",
      "What is the health insurance coverage?"
    ]
  },
};

interface Message {
  id: string;
  text: string;
  sender: "bot" | "user";
  isLocal?: boolean;
  refCount?: number;
}

export default function MurshidAssistant() {
  const { lang, dir } = usePreferences();
  const { user } = useAuth();
  const s = STRINGS[lang];
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [isTyping, setIsTyping] = useState(false);
  const [studentName, setStudentName] = useState<string>(() => {
    return localStorage.getItem("murshid_student_name") || "";
  });
  const [hasGreeted, setHasGreeted] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const isDragging = useRef(false);

  const markdownContent = useMemo(() => {
    return Object.entries(markdownFiles).map(([path, content]) => ({
      name: path.split('/').pop()?.replace('.md', '') || 'Info',
      text: (content as any).default || content
    }));
  }, []);


  useEffect(() => {
    if (user?.user_metadata?.full_name && !studentName) {
      let name = user.user_metadata.full_name.split(" ")[0];
      // Clean name from common titles to avoid "Engineer Engineer"
      name = name.replace(/^(المهندس|مهندس|دكتور|الاستاذ|الأستاذ|المهندسة|مهندسة)\s*/, "").trim();
      
      // If name is just one of these titles or empty after cleaning
      if (!name || ["المهندس", "مهندس", "المهندسة", "مهندسة"].includes(name)) {
        name = "";
      }
      
      setStudentName(name);
      localStorage.setItem("murshid_student_name", name);
    }
  }, [user, studentName]);

  useEffect(() => {
    if (messages.length === 0 && open) {
      const greeting = studentName && !["المهندس", "مهندس"].includes(studentName)
        ? (lang === 'ar' ? `أهلاً بك يا مهندس ${studentName}! أنا مساعد مرشد الذكي، كيف بقدر أساعدك اليوم؟` : `Welcome, Engineer ${studentName}! I am Murshid AI, how can I help you today?`)
        : s.welcome;
      setMessages([{ id: "welcome", text: greeting, sender: "bot" }]);
    }
  }, [open, s.welcome, studentName, lang]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping, minimized]);

  const localSearch = (query: string) => {
    const q = query.toLowerCase();
    const normalizedQuery = q.replace(/[؟?.,!]/g, "").trim();
    const words = normalizedQuery.split(/\s+/).filter(w => w.length > 2);
    const stems = words.map(w => w.replace(/^ال/, ""));
    const results: { text: string, score: number }[] = [];

    markdownContent.forEach(file => {
      // Split into sections by headers or questions
      const sections = file.text.split(/\n(?=#{1,3}\s+|س\d*:|\*\*س\d*:)/);
      sections.forEach(section => {
        const lowerSection = section.toLowerCase();
        const sectionWords = lowerSection.split(/\s+/);
        const sectionStems = sectionWords.map(w => w.replace(/^ال/, ""));
        
        let score = 0;

        // 1. Phrase match
        if (lowerSection.includes(normalizedQuery)) score += 100;

        // 2. Word matches
        words.forEach(word => {
          if (lowerSection.includes(word)) score += 10;
          if (sectionWords.includes(word)) score += 15;
        });

        // 3. Stem matches
        stems.forEach(stem => {
          if (sectionStems.some(s => s === stem || s.includes(stem))) score += 12;
        });

        if (score > 5) {
          results.push({
            text: `${s.prefix}\n\n${section.trim()}`,
            score: score
          });
        }
      });
    });

    if (results.length > 0) {
      // Sort by best match
      const sorted = results.sort((a, b) => b.score - a.score);
      const best = sorted[0];
      return { text: best.text, count: Math.min(results.length, 8) };
    }
    return null;
  };

  const handleSend = async () => {
    if (!input.trim() || isTyping) return;
    const userMsg: Message = { id: Date.now().toString(), text: input, sender: "user" };
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setIsTyping(true);

    try {
      const isFirst = messages.length <= 1 && !hasGreeted;
      const aiResponse = await performRAG(input, studentName, isFirst);

      if (isFirst) setHasGreeted(true);

      if (aiResponse.success && aiResponse.answer) {
        // Try to detect if the user introduced themselves
        const introPatterns = [
          /(?:اسمي|ناديلي|أنا|انا|بتقدر تحكيلي)\s+([آ-يa-zA-Z]+)/,
          /أنا\s+المهندس\s+([آ-يa-zA-Z]+)/
        ];
        
        let detectedName = "";
        for (const pattern of introPatterns) {
          const match = input.match(pattern);
          if (match && match[1]) {
            detectedName = match[1];
            break;
          }
        }

        if (detectedName && detectedName !== studentName) {
          const cleanName = detectedName.replace(/^(المهندس|مهندس|دكتور|الاستاذ|الأستاذ)\s*/, "").trim();
          if (cleanName) {
            setStudentName(cleanName);
            localStorage.setItem("murshid_student_name", cleanName);
          }
        }

        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          text: aiResponse.answer!,
          sender: "bot",
          refCount: aiResponse.context?.length || 0
        }]);
      } else {
        const local = localSearch(input);
        setMessages(prev => [...prev, {
          id: Date.now().toString(),
          text: (local?.text || s.noAnswer),
          sender: "bot",
          isLocal: true,
          refCount: local?.count
        }]);
      }
    } catch (err) {
      const local = localSearch(input);
      setMessages(prev => [...prev, {
        id: Date.now().toString(),
        text: (local?.text || s.noAnswer),
        sender: "bot",
        isLocal: true,
        refCount: local?.count
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  const clearChat = () => {
    setMessages([{ id: "welcome", text: studentName ? (lang === 'ar' ? `أهلاً بك يا مهندس ${studentName}! كيف بقدر أساعدك اليوم؟` : `Welcome, Engineer ${studentName}! How can I help you today?`) : s.welcome, sender: "bot" }]);
    setHasGreeted(false);
  };

  // FAB Position logic
  const [position, setPosition] = useState(() => {
    const saved = localStorage.getItem("murshid_ai_pos");
    return saved ? JSON.parse(saved) : { x: 0, y: 0 };
  });

  const handleDragEnd = (_: any, info: any) => {
    const screenWidth = window.innerWidth;
    const snapRight = screenWidth - 56 - 48;
    const targetX = info.point.x < screenWidth / 2 ? 0 : snapRight;
    const newPos = { x: targetX, y: position.y + info.offset.y };
    setPosition(newPos);
    localStorage.setItem("murshid_ai_pos", JSON.stringify(newPos));
    setTimeout(() => { isDragging.current = false; }, 150);
  };

  return (
    <>
      <AnimatePresence>
        {!open && (
          <motion.button
            key="fab"
            drag
            dragMomentum={false}
            onDragStart={() => { isDragging.current = true; }}
            onDragEnd={handleDragEnd}
            animate={{ x: position.x, y: position.y, opacity: 1, scale: 1 }}
            initial={{ opacity: 0, scale: 0.8 }}
            exit={{ opacity: 0, scale: 0.8 }}
            whileHover={{ scale: 1.1 }}
            onClick={() => { if (!isDragging.current) { setOpen(true); setMinimized(false); } }}
            className="fixed bottom-24 left-6 z-[100] h-14 w-14 rounded-full flex items-center justify-center bg-gradient-to-br from-accent via-accent to-amber-500 shadow-[0_0_30px_hsl(var(--accent)/0.4)] cursor-grab active:cursor-grabbing"
          >
            <Sparkles className="h-6 w-6 text-accent-foreground stroke-[2.5]" />
            <motion.span className="absolute inset-0 rounded-full bg-accent/40" animate={{ scale: [1, 1.8, 1], opacity: [0.3, 0, 0.3] }} transition={{ duration: 2.5, repeat: Infinity }} />
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {open && (
          <motion.div
            key="chat"
            dir={dir}
            initial={{ opacity: 0, scale: 0.9, y: 40 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 40 }}
            className={cn(
              "fixed bottom-8 left-8 z-[100] rounded-[2rem] overflow-hidden border border-accent/20 bg-card/95 backdrop-blur-3xl shadow-[0_20px_50px_-12px_rgba(0,0,0,0.5)] transition-all duration-500",
              minimized ? "w-64 h-14" : "w-[420px] h-[650px] max-w-[calc(100vw-4rem)]"
            )}
          >
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 bg-slate-900/90 border-b border-white/5 text-white">
              <div className="flex items-center gap-3">
                <div className="h-8 w-8 rounded-full bg-accent/20 flex items-center justify-center ring-1 ring-accent/40">
                  <Bot className="h-4 w-4 text-accent" />
                </div>
                <div className="flex flex-col">
                  <h3 className="text-xs font-black tracking-widest uppercase text-accent leading-none mb-1">{s.title}</h3>
                  <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    <span className="text-[9px] font-bold text-white/40 uppercase tracking-tighter">
                      Cloud Powered
                    </span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button onClick={clearChat} className="h-8 w-8 rounded-xl flex items-center justify-center hover:bg-white/5 transition-colors text-white/60 hover:text-white"><Trash2 className="h-4 w-4" /></button>
                <button onClick={() => setMinimized(!minimized)} className="h-8 w-8 rounded-xl flex items-center justify-center hover:bg-white/5 transition-colors text-white/60 hover:text-white"><Minus className="h-4 w-4" /></button>
                <button onClick={() => setOpen(false)} className="h-8 w-8 rounded-xl flex items-center justify-center hover:bg-red-500/20 transition-colors text-white/60 hover:text-red-400"><X className="h-4 w-4" /></button>
              </div>
            </div>

            {!minimized && (
              <div className="flex flex-col h-[calc(100%-64px)]">
                <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-hide">
                  {user ? (
                    <>
                      {messages.map((msg) => (
                        <motion.div key={msg.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className={cn("flex gap-3", msg.sender === 'user' ? "flex-row-reverse" : "flex-row")}>
                          <div className={cn("h-8 w-8 rounded-full flex items-center justify-center shrink-0 shadow-sm", msg.sender === 'user' ? "bg-accent" : "bg-slate-800")}>
                            {msg.sender === 'user' ? <UserIcon className="h-4 w-4 text-white" /> : <Bot className="h-4 w-4 text-accent" />}
                          </div>
                          <div
                            dir={lang === 'ar' ? 'rtl' : 'ltr'}
                            className={cn(
                              "max-w-[85%] px-5 py-3.5 rounded-2xl text-[13px] font-bold leading-relaxed shadow-lg transition-all",
                              msg.sender === 'user' ? "bg-accent text-white rounded-tr-none" : "bg-white dark:bg-white/5 border border-border/50 text-foreground rounded-tl-none",
                              lang === 'ar' ? "text-right" : "text-left"
                            )}
                            style={{ unicodeBidi: "plaintext" }}
                          >
                            {msg.text.split('\n').map((line, i) => <p key={i} className={i > 0 ? "mt-2" : ""}>{line}</p>)}

                            {/* Suggestions for Welcome Message */}
                            {msg.id === 'welcome' && s.suggestions && (
                              <div className="mt-4 flex flex-wrap gap-2">
                                {s.suggestions.map((suggest: string) => (
                                  <button
                                    key={suggest}
                                    onClick={() => {
                                      setInput(suggest);
                                      setTimeout(() => document.getElementById('murshid-send-btn')?.click(), 50);
                                    }}
                                    className="px-3 py-1.5 bg-accent/10 border border-accent/20 rounded-xl text-[11px] font-black text-accent hover:bg-accent/20 transition-all"
                                  >
                                    {suggest}
                                  </button>
                                ))}
                              </div>
                            )}

                            {/* Message Footer / Metadata */}
                            <div className="mt-3 pt-2 border-t border-black/5 dark:border-white/5 flex items-center justify-between gap-4">
                              {msg.sender === 'bot' && msg.refCount !== undefined && msg.refCount > 0 && (
                                <div className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-tighter text-accent/70 bg-accent/5 px-2 py-0.5 rounded-md">
                                  <Sparkles className="w-2.5 h-2.5" />
                                  <span>{lang === 'ar' ? `${msg.refCount} مراجع تم تحليلها` : `${msg.refCount} References Analyzed`}</span>
                                </div>
                              )}
                              {msg.isLocal && (
                                <span className="text-[9px] opacity-40 font-bold italic uppercase tracking-widest">{lang === 'ar' ? "محرك محلي" : "Local Engine"}</span>
                              )}
                            </div>
                          </div>
                        </motion.div>
                      ))}
                      {isTyping && (
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex gap-3 items-center">
                          <div className="h-8 w-8 rounded-full bg-slate-800 flex items-center justify-center"><Bot className="h-4 w-4 text-accent animate-pulse" /></div>
                          <div className="flex flex-col gap-1.5">
                            <span className="text-[10px] font-bold text-accent/60 animate-pulse uppercase tracking-widest">{s.thinking}</span>
                            <div className="flex gap-1">
                              {[0, 1, 2].map(i => <motion.span key={i} animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }} className="w-1.5 h-1.5 rounded-full bg-accent" />)}
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </>
                  ) : (
                    <div className="h-full flex flex-col items-center justify-center text-center">
                      <Lock className="h-14 w-14 text-accent mb-6 opacity-20" />
                      <h4 className="font-black text-xl mb-2">{lang === 'ar' ? "وصول خاص" : "Private Access"}</h4>
                      <p className="text-sm text-muted-foreground font-bold px-8 leading-relaxed mb-8">{lang === 'ar' ? "يرجى تسجيل الدخول لتفعيل قدرات مُرشد الذكية." : "Sign in to activate Murshid AI capabilities."}</p>
                      <a href="/auth" className="px-10 py-3.5 bg-accent text-white rounded-2xl font-black text-sm shadow-xl hover:scale-105 transition-all">Login Now</a>
                    </div>
                  )}
                </div>

                {user && (
                  <div className="p-6 border-t border-border/40 bg-white/30 dark:bg-black/20 backdrop-blur-md">
                    <div className="relative flex items-center gap-2">
                      <input
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && handleSend()}
                        placeholder={s.placeholder}
                        disabled={isTyping}
                        className="flex-1 bg-background border border-border/60 rounded-2xl py-4 px-6 text-sm font-black focus:outline-none focus:ring-2 focus:ring-accent/40 transition-all shadow-inner disabled:opacity-50"
                      />
                      <button 
                        id="murshid-send-btn"
                        onClick={handleSend} 
                        disabled={!input.trim() || isTyping} 
                        className="h-12 w-12 rounded-2xl bg-slate-900 text-accent flex items-center justify-center shadow-2xl hover:scale-105 active:scale-95 transition-all disabled:opacity-50 border border-accent/20"
                      >
                        <Send className="h-5 w-5" />
                      </button>
                    </div>
                    <div className="mt-3 flex items-center justify-center gap-2 text-[10px] font-bold text-accent/60 uppercase tracking-widest">
                      <Sparkles className="w-3 h-3" />
                      <span>Powered by GPT-4o Mini</span>
                    </div>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
