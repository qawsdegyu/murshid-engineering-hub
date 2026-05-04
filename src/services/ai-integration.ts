import { supabase } from "@/lib/supabase";

const OLLAMA_BASE_URL = "http://localhost:11434";
const CHAT_MODEL = "llama3.2:3b";
const EMBED_MODEL = "nomic-embed-text";

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const OPENROUTER_KEY = import.meta.env.VITE_OPENROUTER_API_KEY;
const OPENROUTER_MODEL = "openai/gpt-4o-mini";

// Dynamically import all markdown files from the /data directory at the root
const markdownFiles = import.meta.glob("/data/*.md", {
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

export async function detectOllama() {
  try {
    const response = await fetch(`${OLLAMA_BASE_URL}/api/tags`);
    if (!response.ok) throw new Error();
    const data = await response.json();
    return { status: "online", models: data.models?.map((m: any) => m.name) || [] };
  } catch {
    return { status: "offline", models: [] };
  }
}

async function getQueryEmbedding(query: string) {
  try {
    const response = await fetch(`${OLLAMA_BASE_URL}/api/embeddings`, {
      method: "POST",
      body: JSON.stringify({ model: EMBED_MODEL, prompt: query }),
    });
    const data = await response.json();
    return data.embedding || null;
  } catch { return null; }
}

export async function fetchSupabaseContext(query: string): Promise<string[]> {
  const cleanQuery = query.replace(/[؟?.,!]/g, "").trim();
  const words = cleanQuery.split(/\s+/).filter(w => w.length > 3);
  const rawContexts: { content: string, score: number, type: string }[] = [];

  try {
    // 1. Semantic Search (Priority)
    const embedding = await getQueryEmbedding(query);
    if (embedding) {
      const { data: vectorDocs } = await supabase.rpc("match_documents", {
        query_embedding: embedding,
        match_threshold: 0.01,
        match_count: 10,
      });
      if (vectorDocs) {
        vectorDocs.forEach((doc: any) => {
          let score = 5; // Base semantic score
          words.forEach(w => { if (doc.content.includes(w)) score += 5; });
          rawContexts.push({ content: doc.content, score, type: "Semantic Match" });
        });
      }
    }

    // Improved Keyword Search with Ranking and Synonyms
    const cleanQueryLower = cleanQuery.toLowerCase();
    
    // Add specific synonyms for common student terms
    const searchTerms = [...words];
    if (cleanQueryLower.includes("الميد") || cleanQueryLower.includes("نصفي")) {
      searchTerms.push("نصفي", "Term", "Mid");
    }
    if (cleanQueryLower.includes("فاينل") || cleanQueryLower.includes("نهائي")) {
      searchTerms.push("نهائي", "النهائية");
    }

    for (const word of searchTerms) {
      const { data: wordDocs } = await supabase
        .from("documents")
        .select("content")
        .ilike("content", `%${word}%`)
        .limit(10);

      if (wordDocs) {
        wordDocs.forEach((doc: any) => {
          let score = 0;
          searchTerms.forEach(w => { if (doc.content.includes(w)) score += 15; });
          
          if (doc.content.includes("بداية امتحانات")) score += 40;
          if (doc.content.includes("امتحان نصفي") || doc.content.includes("Mid Term")) score += 40;
          
          if (cleanQuery.includes("الثاني")) {
            if (doc.content.includes("الفصل الثاني")) score += 100;
            if (doc.content.includes("الفصل الأول") && !doc.content.includes("الفصل الثاني")) score -= 150;
          }
          if (cleanQuery.includes("الأول")) {
            if (doc.content.includes("الفصل الأول")) score += 100;
            if (doc.content.includes("الفصل الثاني") && !doc.content.includes("الفصل الأول")) score -= 150;
          }

          if (!rawContexts.some(c => c.content.substring(0, 50) === doc.content.substring(0, 50))) {
            rawContexts.push({ content: doc.content, score, type: `Match Score: ${score}` });
          }
        });
      }
    }

    const sorted = rawContexts
      .sort((a, b) => b.score - a.score)
      .slice(0, 2);

    return sorted.map(c => `[${c.type}] ${c.content}`);
  } catch (error) {
    console.error(error);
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
  const relevantChunks: string[] = [];

  // Iterate through all imported markdown files
  Object.entries(markdownFiles).forEach(([path, content]) => {
    const fileName = path.split('/').pop()?.replace('.md', '') || 'Document';
    const text = (content as any).default || content;
    
    // Split by headers OR by question markers (س: or س1:) for better granularity
    const sections = text.split(/\n(?=#{1,3}\s+|س\d*:|\*\*س\d*:)/);
    
    sections.forEach(section => {
      const normalizedSection = normalizeArabic(section);
      const directMatch = normalizedSection.includes(normalizedQuery);
      
      // Calculate keyword score
      let keywordScore = 0;
      words.forEach(word => {
        if (normalizedSection.includes(word)) keywordScore++;
      });

      if (directMatch || keywordScore >= 1) {
        // Boost score if it's a direct match or contains many keywords
        const weight = directMatch ? 10 : keywordScore;
        relevantChunks.push(JSON.stringify({
          text: `[مرجع من ${fileName}]: ${section.trim()}`,
          score: weight
        }));
      }
    });
  });

  // Sort by score and take top 5
  return relevantChunks
    .map(c => JSON.parse(c))
    .sort((a, b) => b.score - a.score)
    .slice(0, 5)
    .map(c => c.text);
}

export async function performRAG(userQuestion: string): Promise<AIResponse> {
  try {
    const [supabaseContext, lawsContext] = await Promise.all([
      fetchSupabaseContext(userQuestion),
      findRelevantLaws(userQuestion)
    ]);

    const combinedContext = [
      ...supabaseContext.map(c => `[بيانات الموقع]: ${c}`),
      ...lawsContext.map(c => c)
    ].join("\n\n---\n\n");

    const contextString = combinedContext || "لا يوجد سياق مباشر. أجب بناءً على معرفتك العامة بسياسات الجامعات الأردنية ولكن بحذر.";

    const systemPrompt = `أنت "مُساعد مُرشد الذكي". 
أجب بلهجة أردنية بيضاء ودودة. ابدأ بعبارة ترحيبية.
استخدم المراجع الموفرة فقط. اترك مسافة حول الكلمات الإنجليزية والأرقام.
رتب الإجابة بنقاط واضحة.`;

    const userPrompt = `[REFERENCES]
${contextString}

[USER QUESTION]
${userQuestion}`;

    // 1. Try OpenRouter (Cloud)
    if (OPENROUTER_KEY) {
      try {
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

        if (orResponse.ok) {
          const orData = await orResponse.json();
          return { 
            success: true, 
            answer: orData.choices[0].message.content, 
            context: combinedContext.split("\n\n---\n\n") 
          };
        }
      } catch (err) {
        console.warn("OpenRouter failed, falling back to Ollama...");
      }
    }

    // 2. Fallback to Ollama (Local)
    const ollamaPrompt = `${systemPrompt}\n\n[REFERENCES]\n${contextString}\n\n[USER QUESTION]\n${userQuestion}\n\n[SMART ANSWER]`;
    
    const response = await fetch(`${OLLAMA_BASE_URL}/api/generate`, {
      method: "POST",
      body: JSON.stringify({
        model: CHAT_MODEL,
        prompt: ollamaPrompt,
        stream: false,
        options: { temperature: 0.2, num_predict: 500 }
      }),
    });

    if (!response.ok) throw new Error("Ollama is offline");

    const data = await response.json();
    return { success: true, answer: data.response, context: combinedContext.split("\n\n---\n\n") };
  } catch (err: any) {
    console.error("RAG Error:", err);
    return { success: false, error: err.message };
  }
}
