import { supabase } from "@/lib/supabase";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const OPENROUTER_KEY = (import.meta.env.VITE_OPENROUTER_API_KEY || (typeof process !== 'undefined' ? process.env.OPENROUTER_API_KEY : '')) as string;
const OPENROUTER_MODEL = "openai/gpt-4o-mini";

// Dynamically import all markdown files from the /data directory at the root
const markdownFiles = import.meta.glob("../../data/*.md", {
  query: "?raw",
  eager: true,
}) as Record<string, { default: string }>;

export interface AIResponse {
  success: boolean;
  answer?: string;
  context?: string[];
  error?: string;
  suggestion?: string;
}



export async function fetchSupabaseContext(query: string): Promise<string[]> {
  const isDemoMode = import.meta.env.VITE_USE_LIVE_SUPABASE !== 'true';
  if (isDemoMode) {
    // In demo mode, we can return some "Experimental" mock results for common queries
    const lowerQuery = query.toLowerCase();
    if (lowerQuery.includes("موعد") || lowerQuery.includes("امتحان")) {
      return ["[بيانات تجريبية]: تبدأ امتحانات الميد في الأسبوع الثامن من الفصل الدراسي حسب التقويم الجامعي التجريبي."];
    }
    return [];
  }

  const cleanQuery = query.replace(/[؟?.,!]/g, "").trim();
  const words = cleanQuery.split(/\s+/).filter(w => w.length > 2);
  const rawContexts: { content: string, score: number, type: string }[] = [];

  try {
    // Improved Keyword Search with Ranking and Synonyms
    const cleanQueryLower = normalizeArabic(cleanQuery);
    
    // Add specific synonyms for common student terms
    const searchTerms = [...words];
    if (cleanQueryLower.includes("ميد") || cleanQueryLower.includes("نصفي")) {
      searchTerms.push("نصفي", "Term", "Mid");
    }
    if (cleanQueryLower.includes("فاينل") || cleanQueryLower.includes("نهائي")) {
      searchTerms.push("نهائي", "النهائية");
    }
    if (cleanQueryLower.includes("عميد") || cleanQueryLower.includes("رئيس")) {
      searchTerms.push("شروط", "تعيين", "مواصفات", "صلاحيات");
    }
    if (cleanQueryLower.includes("اسقاط") || cleanQueryLower.includes("سحب") || cleanQueryLower.includes("انسحاب") || cleanQueryLower.includes("تأجيل")) {
      searchTerms.push("انسحاب", "سحب", "تأجيل", "انقطاع", "إسقاط", "تأجيل الدراسة", "إسقاط المواد");
    }

    if (searchTerms.length === 0) return [];

    // Fetch in parallel for performance
    const searchTasks = [
      supabase.from("documents").select("content").ilike("content", `%${cleanQuery}%`).limit(5),
      ...searchTerms.map(word => 
        supabase
          .from("documents")
          .select("content")
          .ilike("content", `%${word}%`)
          .limit(5)
      )
    ];

    const results = await Promise.all(searchTasks);

    results.forEach(({ data: wordDocs }) => {
      if (wordDocs) {
        wordDocs.forEach((doc: any) => {
          let score = 0;
          const docNormalized = normalizeArabic(doc.content);
          
          searchTerms.forEach(w => {
            if (docNormalized.includes(normalizeArabic(w))) {
              score += 20;
              if (docNormalized.split(/\s+/).includes(normalizeArabic(w))) score += 30;
            }
          });
          
          if (docNormalized.includes(cleanQueryLower)) score += 100;
          if (doc.content.includes("بداية امتحانات")) score += 40;
          if (doc.content.includes("امتحان نصفي") || doc.content.includes("Mid Term")) score += 40;
          
          if (cleanQuery.includes("الثاني")) {
            if (doc.content.includes("الفصل الثاني")) score += 100;
          }
          if (cleanQuery.includes("الأول")) {
            if (doc.content.includes("الفصل الأول")) score += 100;
          }

          if (score > 0) {
            rawContexts.push({ content: doc.content, score, type: `DB Match (Score: ${score})` });
          }
        });
      }
    });

    const sorted = rawContexts
      .sort((a, b) => b.score - a.score)
      .filter((v, i, a) => a.findIndex(t => t.content.substring(0, 50) === v.content.substring(0, 50)) === i)
      .slice(0, 6); // Increased from 3 to 6

    return sorted.map(c => `[${c.type}] ${c.content}`);
  } catch (error) {
    console.error("Supabase Context Error:", error);
    return [];
  }
}

// Normalize Arabic text to handle common spelling variations (ة/ه, أ/ا/إ, etc.)
function normalizeArabic(text: string): string {
  return text
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/[ىي]/g, "ي")
    .replace(/[ًٌٍَُِّ]/g, "") // Remove diacritics
    .toLowerCase()
    .trim();
}

// Function to find relevant info from our local Markdown data bank
function findRelevantLaws(query: string): string[] {
  const normalizedQuery = normalizeArabic(query);
  const words = normalizedQuery.split(/\s+/).filter(w => w.length > 2);
  const stems = words.map(w => w.replace(/^ال/, ""));
  const relevantChunks: { text: string; score: number }[] = [];

  Object.entries(markdownFiles).forEach(([path, content]) => {
    const fileName = path.split('/').pop()?.replace('.md', '') || 'Document';
    const text = (content as any).default || content;
    
    // Better splitting: prioritize splitting by question/answer or sections
    const sections = text.split(/\n(?=#{1,3}\s+|س\d*:|\*\*س\d*:)/);
    
    sections.forEach(section => {
      const normalizedSection = normalizeArabic(section);
      const sectionWords = normalizedSection.split(/\s+/);
      const sectionStems = sectionWords.map(w => w.replace(/^ال/, ""));
      
      let score = 0;

      // 1. Exact Phrase Match (Strongest)
      if (normalizedSection.includes(normalizedQuery)) score += 200;

      // 2. Word matches
      words.forEach(word => {
        if (normalizedSection.includes(word)) score += 15;
        if (sectionWords.includes(word)) score += 25; // Bonus for whole word
      });

      // 3. Stem matches (handles "the" prefix)
      stems.forEach(stem => {
        if (sectionStems.some(s => s === stem || s.includes(stem))) score += 20;
      });

      if (score > 10) {
        relevantChunks.push({
          text: `[مرجع من ${fileName}]: ${section.trim()}`,
          score: score
        });
      }
    });
  });

  // Sort by score and take top 8
  return relevantChunks
    .sort((a, b) => b.score - a.score)
    .filter((v, i, a) => a.findIndex(t => t.text.substring(0, 100) === v.text.substring(0, 100)) === i)
    .slice(0, 8) // Increased from 4 to 8
    .map(c => c.text);
}

export async function performRAG(userQuestion: string, userName?: string, isFirstMessage?: boolean): Promise<AIResponse> {
  try {
    const [supabaseContext, lawsContext] = await Promise.all([
      fetchSupabaseContext(userQuestion),
      findRelevantLaws(userQuestion)
    ]);

    const isDemoMode = import.meta.env.VITE_USE_LIVE_SUPABASE !== 'true';
    const combinedContext = [
      ...supabaseContext.map(c => `[بيانات الموقع]: ${c}`),
      ...lawsContext.map(c => c)
    ].join("\n\n---\n\n");

    const contextString = combinedContext || "لا يوجد سياق مباشر. أجب بناءً على معرفتك العامة بسياسات الجامعات الأردنية ولكن بحذر.";

    const systemPrompt = `أنت "مُساعد مُرشد الذكي". 
${isDemoMode ? "ملاحظة: أنت تعمل الآن في (الوضع التجريبي - Experimental Mode) للعرض التقديمي." : ""}
وظيفتك الإجابة على استفسارات طلاب جامعة البلقاء التطبيقية (BAU) بناءً على المراجع المقدمة فقط.

${userName && !["المهندس", "مهندس", "المهندسة", "مهندسة"].includes(userName) 
  ? `اسم الطالب الذي يتحدث معك هو: ${userName}. ناده دائماً بلقب "مهندس ${userName}".` 
  : "ناده دائماً بلقب 'يا مهندس' فقط دون تكرار كلمة مهندس إذا كان الاسم غير معروف أو هو نفسه كلمة مهندس."}

قواعد الإجابة:
1. أجب بلهجة أردنية بيضاء (عمانية/بلقاوية) ودودة جداً.
2. الترحيب:
   - في أول رسالة (${isFirstMessage ? "نعم" : "لا"}): ابدأ بـ "أهلاً بك يا مهندس ${userName || "[الاسم]"}!" ثم سطر جديد، ثم الإجابة.
   - في الرسائل التالية: لا تكرر "أهلاً" أو "مرحباً". ابدأ الإجابة مباشرة، ويمكنك مناداة الطالب باسمه (يا مهندس ${userName || ""}) في سياق الحديث بشكل طبيعي.
3. كن دقيقاً جداً وحلل المراجع بعمق:
   - اقرأ كل المراجع المقدمة بتركيز عالٍ.
   - إذا كانت المعلومة موجودة في المراجع، اذكرها بوضوح وقم بربط التفاصيل ببعضها إذا لزم الأمر.
   - إذا لم تجدها، قل "عذراً يا مهندس${userName ? ` ${userName}` : ""}، لم أجد معلومة أكيدة بخصوص هذا الموضوع حالياً".
4. فكر قبل الإجابة: قم بتحليل السؤال ومقارنته بالمراجع المتاحة بدقة، ولا تتسرع في النفي إذا كان هناك جزء من المعلومة متاحاً.
5. لا تخمن تواريخ أو قوانين من عندك إذا لم تكن في المراجع.
6. رتب الإجابة في نقاط قصيرة وسهلة القراءة.
7. اترك مسافة حول الكلمات الإنجليزية والأرقام.
8. لا تذكر أسماء المراجع أو أرقام الصفحات نهائياً.
9. أجب **فقط** على السؤال المطروح بدقة.
10. إذا طلب المستخدم تغيير اسمه، فافعل ذلك فوراً.
11. إذا شعرت أن المراجع غير كافية ولكنها قريبة من الموضوع، حاول استنتاج الإجابة المنطقية مع التنويه أنها "بناءً على المعلومات المتاحة".`;

    const userPrompt = `[USER NAME]: ${userName || "Unknown"}
[IS FIRST MESSAGE]: ${isFirstMessage ? "Yes" : "No"}

[REFERENCES]
${contextString}

[USER QUESTION]
${userQuestion}`;

    // Use OpenRouter (Cloud)
    if (!OPENROUTER_KEY) {
      throw new Error("OpenRouter API Key is missing");
    }

    const orResponse = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENROUTER_KEY}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://murshid-bau.com",
        "X-Title": "Murshid AI Assistant"
      },
      body: JSON.stringify({
        model: OPENROUTER_MODEL,
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ],
        temperature: 0.3
      }),
    });

    if (!orResponse.ok) {
      const errorData = await orResponse.json();
      throw new Error(errorData.error?.message || "OpenRouter failed");
    }

    const orData = await orResponse.json();
    return { 
      success: true, 
      answer: orData.choices[0].message.content, 
      context: combinedContext ? combinedContext.split("\n\n---\n\n") : []
    };

  } catch (err: any) {
    console.error("RAG Error:", err);
    return { success: false, error: err.message };
  }
}

/**
 * Detects if Ollama is running locally and returns available models.
 * Used primarily in the Admin Dashboard for AI diagnostics.
 */
export async function detectOllama(): Promise<{ status: string; models: string[] }> {
  try {
    const response = await fetch("http://localhost:11434/api/tags", {
      method: "GET",
      headers: { "Content-Type": "application/json" }
    });
    
    if (!response.ok) throw new Error("Ollama not responding");
    
    const data = await response.json();
    return {
      status: "online",
      models: data.models?.map((m: any) => m.name) || []
    };
  } catch (err) {
    return {
      status: "offline",
      models: []
    };
  }
}
