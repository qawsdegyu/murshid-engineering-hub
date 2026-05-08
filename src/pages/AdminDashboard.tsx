import React, { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useAuth } from "@/contexts/AuthContext";
import { usePreferences } from "@/contexts/PreferencesContext";
import PageHeader from "@/components/PageHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  ShieldAlert, Users, Building2, Utensils, Edit, Trash2, Plus, X, Save,
  GraduationCap, BookOpen, Megaphone, Settings as SettingsIcon, LayoutTemplate, FileText,
  Sparkles, Cpu, Terminal, RefreshCw, AlertCircle, LayoutDashboard,
  Database, Copy
} from "lucide-react";
import { performRAG, detectOllama, type AIResponse } from "@/services/ai-integration";
import { toast } from "sonner";
import { cn, sanitize } from "@/lib/utils";
import { supabase } from "@/lib/supabase";
import FileUpload from "@/components/FileUpload";

import { isUserAdmin } from "@/lib/admin";

const MAJORS = [
  { id: "computer", name: "هندسة الحاسوب والبرمجيات" },
  { id: "network-security", name: "أمن الشبكات والسيبراني" },
  { id: "mechatronics", name: "هندسة الميكاترونكس" },
  { id: "autotronics", name: "هندسة الأوتوترونكس" },
  { id: "civil", name: "هندسة الطرق والجسور" },
  { id: "architecture", name: "الهندسة المعمارية" },
  { id: "telecom", name: "هندسة الاتصالات" },
  { id: "electrical", name: "هندسة القوى الكهربائية" },
  { id: "mechanical", name: "هندسة الميكانيك العام" },
  { id: "chemical", name: "هندسة الصناعات الكيميائية" },
  { id: "industrial", name: "الهندسة الصناعية" },
  { id: "thermal", name: "الآلات الحرارية والهيدروليكية" },
];

export default function AdminDashboard() {
  const { user } = useAuth();
  const { lang, dir } = usePreferences();
  const navigate = useNavigate();
  const ar = lang === "ar";

  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") || "professors";
  const shouldOpenModal = searchParams.get("openModal") === "true";

  const [activeTab, setActiveTab] = useState(initialTab);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(shouldOpenModal);
  const [modalType, setModalType] = useState<string | null>(shouldOpenModal ? initialTab : null);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [uploadedUrls, setUploadedUrls] = useState<Record<string, string>>({});
  const [menuItems, setMenuItems] = useState<any[]>([]);
  const [buildingFloors, setBuildingFloors] = useState<any[]>([]);

  // Supabase Data State
  const [data, setData] = useState<any>({
    professors: [],
    buildings: [],
    restaurants: [],
    majors: [],
    courses: [],
    announcements: [],
    ads: [],
    resources: []
  });
  const [isLoading, setIsLoading] = useState(false);

  // AI State
  const [aiQuery, setAiQuery] = useState("");
  const [aiResult, setAiResult] = useState<AIResponse | null>(null);
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [ollamaStatus, setOllamaStatus] = useState<{ status: string, models: string[] }>({ status: "checking", models: [] });

  // Fetch Data
  useEffect(() => {
    if (activeTab && activeTab !== "settings" && activeTab !== "ai") {
      fetchData(activeTab);
    }
    if (activeTab === "ai") {
      checkOllama();
    }
  }, [activeTab]);

  async function checkOllama() {
    const status = await detectOllama();
    setOllamaStatus(status);
  }

  const handleAiSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiQuery.trim()) return;

    setIsAiLoading(true);
    setAiResult(null);
    try {
      const result = await performRAG(aiQuery);
      setAiResult(result);
    } catch (err) {
      setAiResult({ success: false, error: "Unexpected error occurred" });
    } finally {
      setIsAiLoading(false);
    }
  };

  async function fetchData(tab: string) {
    setIsLoading(true);
    const tableName = tab === "restaurants" ? "recreation_places" : tab;
    const { data: result, error } = await supabase
      .from(tableName)
      .select("*");

    if (error) {
      toast.error(ar ? `خطأ في جلب ${tab}` : `Error fetching ${tab}`);
      console.error(error);
    } else {
      setData((prev: any) => ({ ...prev, [tab]: result || [] }));
    }
    setIsLoading(false);
  }

  // Security check
  const isAdmin = isUserAdmin(user?.email);

  if (!isAdmin) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center">
        <ShieldAlert className="w-20 h-20 text-destructive mb-6" />
        <h2 className="text-3xl font-black text-foreground mb-3">
          {ar ? "وصول غير مصرح" : "Unauthorized Access"}
        </h2>
        <p className="text-lg text-muted-foreground font-bold max-w-md mx-auto">
          {ar ? "هذه الصفحة مخصصة لمديري النظام فقط. حسابك غير مصرح له بالدخول." : "This page is strictly for system administrators. Your account does not have access."}
        </p>
      </div>
    );
  }

  const handleDelete = (item: string) => {
    toast.success(ar ? `تم حذف ${item} بنجاح` : `Successfully deleted ${item}`);
  };

  const openModal = (type: string, item?: any) => {
    setModalType(type);
    setEditingItem(item || null);

    // Initialize uploaded URLs from editing item
    if (item) {
      setUploadedUrls({
        image_url: item.image_url || "",
        study_plan_url: item.study_plan_url || "",
        banner_url: item.banner_url || ""
      });
      setBuildingFloors(item.floors || []);
    } else {
      setUploadedUrls({});
      setBuildingFloors([]);
    }

    setIsModalOpen(true);
    setMenuItems(item?.menu || []);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingItem(null);
    setUploadedUrls({});
    setMenuItems([]);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const formData = new FormData(e.target as HTMLFormElement);
    const formValues = Object.fromEntries(formData.entries());

    setIsLoading(true);
    const tableName = modalType === "restaurants" ? "recreation_places" : modalType as string;

    // 1. Prepare and sanitize payload from form data
    const payload: any = {};
    Object.entries(formValues).forEach(([key, value]) => {
      payload[key] = typeof value === "string" ? sanitize(value) : value;
    });

    // Use uploaded URLs if available
    if (uploadedUrls.image_url) payload.image_url = uploadedUrls.image_url;
    if (uploadedUrls.study_plan_url) payload.study_plan_url = uploadedUrls.study_plan_url;
    if (uploadedUrls.banner_url) payload.banner_url = uploadedUrls.banner_url;

    // 2. Generate a random ID if it's a new record and table needs it
    if (!editingItem && !payload.id) {
      // Use a timestamp-based ID for text/string IDs, or a random number
      payload.id = `item-${Date.now()}`;
    }

    // 2. Clean up payload (convert boolean strings, numbers, etc.)
    if (payload.is_global) payload.is_global = payload.is_global === "true";
    if (payload.price_level) payload.price_level = parseInt(payload.price_level);
    if (payload.credit_hours) payload.credit_hours = parseInt(payload.credit_hours);
    if (payload.price_competitive) payload.price_competitive = parseFloat(payload.price_competitive);
    if (payload.price_parallel) payload.price_parallel = parseFloat(payload.price_parallel);

    // 3. Mapping and Cleaning for consistency (Sync with Dashboard.tsx and DB Schema)
    if (modalType === "announcements") {
      // Map to DB columns based on the new SQL schema
      payload.title = payload.title_en || payload.title;
      payload.title_ar = payload.title_ar || payload.titleAr;
      payload.image_url = payload.image_url || payload.imageUrl;
      payload.short_description = payload.short_description_en || payload.short_description;
      payload.short_description_ar = payload.short_description_ar;
      payload.full_description = payload.full_description_en || payload.full_description;
      payload.full_description_ar = payload.full_description_ar;
      payload.badge_ar = payload.badge_ar;
      payload.is_global = payload.is_global === "true";
      payload.target_major = payload.target_major;
      payload.cta_label = payload.cta_label_en || payload.cta_label;
      payload.cta_label_ar = payload.cta_label_ar;
      payload.cta_link = payload.cta_link;

      // Clean up temp keys to avoid Supabase errors
      const keysToRemove = [
        'title_en', 'titleAr', 'imageUrl', 'short_description_en',
        'full_description_en', 'badge_en', 'cta_label_en'
      ];
      keysToRemove.forEach(k => delete payload[k]);
    }
    if (modalType === "ads") {
      // Ensure specific fields are cleaned if necessary
      payload.banner_url = payload.banner_url || uploadedUrls.banner_url;
      // Remove any temporary UI state from payload if it exists
    }
    if (modalType === "buildings") {
      // Handle featured checkbox (FormData only includes it if checked)
      payload.is_featured = formData.get("is_featured") === "on";
      payload.floors = buildingFloors;

      // Clean up deprecated tags
      delete payload.tag_en;
      delete payload.tag_ar;

      // Tags is expected as a comma-separated string from the UI, convert to array for Postgres
      if (typeof payload.tags === "string") {
        payload.tags = payload.tags.split(",").map(t => t.trim()).filter(Boolean);
      }
      // Floors is expected as JSON
      if (typeof payload.floors === "string") {
        try {
          payload.floors = JSON.parse(payload.floors);
        } catch (e) {
          console.error("Invalid JSON for floors");
        }
      }
    }
    if (modalType === "courses") {
      payload.name_en = payload.name_en || payload.name;
      payload.name_ar = payload.name_ar || payload.nameAr;
      payload.credit_hours = parseInt(payload.credit_hours || "3");
      delete payload.name;
      delete payload.nameAr;
      delete payload.instructors; // Column not in DB
    }
    if (modalType === "majors") {
      // Keep snake_case keys
    }
    if (modalType === "restaurants") {
      // Ensure all fields are mapped correctly for Supabase
      payload.name_en = payload.name_en;
      payload.name_ar = payload.name_ar;
      payload.description_en = payload.description_en;
      payload.description_ar = payload.description_ar;
      payload.distance_en = payload.distance_en;
      payload.distance_ar = payload.distance_ar;
      payload.price_level = parseInt(payload.price_level || "1");
      payload.map_url = payload.map_url;
      payload.icon_name = payload.icon_name;
      payload.image_url = uploadedUrls.image_url || payload.image_url;
      payload.menu = menuItems;
    }

    console.log("SENDING PAYLOAD TO", tableName, ":", payload);

    const { error } = await supabase
      .from(tableName)
      .upsert(editingItem ? { ...payload, id: editingItem.id } : payload);

    if (error) {
      let message = error.message;
      if (message.includes("column") && (message.includes("icon_name") || message.includes("menu"))) {
        message = ar 
          ? "يجب تحديث قاعدة البيانات! يرجى تشغيل ملف recreation_places_setup.sql في Supabase." 
          : "Database migration required! Please run the recreation_places_setup.sql file in Supabase.";
      } else if (message.includes("row level security")) {
        message = ar
          ? "ليس لديك صلاحية لإجراء هذا التغيير. تأكد من أن حسابك مسجل كـ Admin في جدول profiles."
          : "Permission denied (RLS). Ensure your account is marked as 'is_admin = true' in the profiles table.";
      }
      toast.error(ar ? `خطأ: ${message}` : `Error: ${message}`);
      console.error("SUPABASE SAVE ERROR DETAILS:", error);
    } else {
      toast.success(ar ? "تم الحفظ بنجاح!" : "Saved successfully!");
      fetchData(modalType as string);
      closeModal();
    }
    setIsLoading(false);
  };

  const confirmDelete = async (tab: string, id: string) => {
    if (!window.confirm(ar ? "هل أنت متأكد من الحذف؟" : "Are you sure you want to delete?")) return;

    setIsLoading(true);
    const tableName = tab === "restaurants" ? "recreation_places" : tab;
    const { error } = await supabase.from(tableName).delete().eq("id", id);

    if (error) {
      toast.error(ar ? "خطأ في الحذف" : "Error deleting");
    } else {
      toast.success(ar ? "تم الحذف بنجاح" : "Deleted successfully");
      fetchData(tab);
    }
    setIsLoading(false);
  };

  const tabs = [
    { id: "professors", icon: Users, label: ar ? "الدكاترة" : "Professors" },
    { id: "buildings", icon: Building2, label: ar ? "المباني" : "Buildings" },
    { id: "restaurants", icon: Utensils, label: ar ? "المطاعم والاستراحات" : "Restaurants" },
    { id: "majors", icon: GraduationCap, label: ar ? "التخصصات" : "Majors" },
    { id: "courses", icon: BookOpen, label: ar ? "المواد الدراسية" : "Courses" },
    { id: "resources", icon: FileText, label: ar ? "الملفات والمصادر" : "Files & Resources" },
    { id: "announcements", icon: Megaphone, label: ar ? "الإعلانات" : "Announcements" },
    { id: "ai", icon: Sparkles, label: ar ? "مساعد الذكاء الاصطناعي" : "AI Assistant" },
    { id: "settings", icon: SettingsIcon, label: ar ? "إعدادات النظام" : "Global Settings" },
  ];

  return (
    <motion.div
      dir={dir}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="max-w-[1440px] mx-auto px-4 md:px-8 pt-28 pb-20"
    >
      <PageHeader
        title={ar ? "التحكم الشامل (CMS)" : "Master Admin CMS"}
        subtitle={ar ? "إدارة كاملة لكل تفاصيل التطبيق دون الحاجة لتعديل الكود البرمجي." : "Complete management of the app content without touching the code."}
        icon={<ShieldAlert className="w-8 h-8 md:w-12 md:h-12 text-primary" />}
        className="mb-8"
        actions={
          <button 
            onClick={() => navigate("/")}
            className="mt-4 flex items-center gap-2 px-4 py-2 rounded-xl bg-surface border border-border/50 text-foreground hover:bg-accent/10 transition-all font-bold text-sm"
          >
            <LayoutDashboard className="w-4 h-4" />
            {ar ? "العودة للرئيسية" : "Back to Hub"}
          </button>
        }
      />

      <div className="bg-surface/50 border border-border/50 rounded-3xl p-4 md:p-8 backdrop-blur-xl shadow-sm">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full flex flex-col md:flex-row gap-6">

          {/* Vertical/Horizontal Sidebar for Tabs */}
          <div className="md:w-64 shrink-0 overflow-x-auto md:overflow-visible pb-2 md:pb-0 no-scrollbar">
            <TabsList className="bg-transparent border-none flex md:flex-col gap-2 h-auto w-max md:w-full">
              {tabs.map(t => (
                <TabsTrigger
                  key={t.id}
                  value={t.id}
                  className="rounded-xl px-5 py-3.5 font-black data-[state=active]:bg-primary data-[state=active]:text-white transition-all text-sm justify-start w-full whitespace-nowrap md:whitespace-normal text-start"
                >
                  <t.icon className="w-4 h-4 ltr:mr-3 rtl:ml-3 shrink-0 inline-block" />
                  {t.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          <div className="flex-1 min-w-0 bg-card rounded-3xl border border-border/50 p-6 shadow-sm overflow-hidden">

            {/* Common Header for each tab */}
            <div className="flex flex-wrap justify-between items-center gap-4 mb-8">
              <h3 className="text-2xl font-black">
                {tabs.find(t => t.id === activeTab)?.label}
              </h3>
              {activeTab !== "settings" && activeTab !== "ai" && (
                <button onClick={() => openModal(activeTab)} className="flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl font-bold hover:opacity-90 transition-opacity shadow-lg shadow-primary/20">
                  <Plus className="w-5 h-5" />
                  {ar ? "إضافة جديد" : "Add New"}
                </button>
              )}
            </div>

            <TabsContent value="professors" className="mt-0 animate-in fade-in duration-300">
              <TableLayout
                headers={[ar ? "الاسم" : "Name", ar ? "القسم" : "Dept", ar ? "المبنى" : "Building"]}
                items={(data.professors || []).map((p: any) => ({
                  id: p.id,
                  col1: ar ? (p.name_ar || p.nameAr || "-") : (p.name_en || p.name || "-"),
                  col2: p.department || "-",
                  col3: (p.office_number || p.officeNumber || p.buildingId) || "-",
                  raw: p
                }))}
                onEdit={(item: any) => openModal("professors", item.raw)}
                onDelete={(item: any) => confirmDelete("professors", item.id)}
                ar={ar}
                isLoading={isLoading}
              />
            </TabsContent>

            <TabsContent value="buildings" className="mt-0 animate-in fade-in duration-300">
              <TableLayout
                headers={[ar ? "المبنى" : "Building", ar ? "الصورة" : "Image", ar ? "الإجراءات" : "Actions"]}
                items={(data.buildings || []).map((b: any) => ({
                  id: b.id,
                  col1: ar ? (b.name_ar || b.nameAr || "-") : (b.name_en || b.name || "-"),
                  col2: b.image_url ? (ar ? "موجودة" : "Available") : (ar ? "لا يوجد" : "None"),
                  col3: "",
                  raw: b
                }))}
                onEdit={(item: any) => openModal("buildings", item.raw)}
                onDelete={(item: any) => confirmDelete("buildings", item.id)}
                ar={ar}
                isLoading={isLoading}
              />
            </TabsContent>

            <TabsContent value="restaurants" className="mt-0 animate-in fade-in duration-300">
              <TableLayout
                headers={[ar ? "الاسم" : "Name", ar ? "المسافة" : "Distance", ar ? "السعر" : "Price"]}
                items={(data.restaurants || []).map((r: any) => ({
                  id: r.id,
                  col1: ar ? (r.name_ar || r.nameAr || "-") : (r.name_en || r.name || "-"),
                  col2: ar ? (r.distance_ar || r.distanceAr || "-") : (r.distance_en || r.distance || "-"),
                  col3: "$".repeat(r.price_level || 1),
                  raw: r
                }))}
                onEdit={(item: any) => openModal("restaurants", item.raw)}
                onDelete={(item: any) => confirmDelete("restaurants", item.id)}
                ar={ar}
                isLoading={isLoading}
              />
            </TabsContent>

            <TabsContent value="majors" className="mt-0 animate-in fade-in duration-300">
              <TableLayout
                headers={[ar ? "التخصص" : "Major", ar ? "التنافس" : "Comp", ar ? "الموازي" : "Para"]}
                items={(data.majors || []).map((m: any) => ({
                  id: m.id,
                  col1: ar ? (m.nameAr || m.name_ar) : (m.name || m.name_en),
                  col2: (m.price_competitive || m.priceCompetitive) + " JOD",
                  col3: (m.price_parallel || m.priceParallel) + " JOD",
                  raw: m
                }))}
                onEdit={(item: any) => openModal("majors", item.raw)}
                onDelete={(item: any) => confirmDelete("majors", item.id)}
                ar={ar}
                isLoading={isLoading}
              />
            </TabsContent>

            <TabsContent value="courses" className="mt-0 animate-in fade-in duration-300">
              <TableLayout
                headers={[ar ? "المادة" : "Course", ar ? "الرمز" : "Code", ar ? "الساعات" : "Hrs"]}
                items={(data.courses || []).map((c: any) => ({
                  id: c.id,
                  col1: ar ? c.name_ar : c.name_en,
                  col2: c.code,
                  col3: c.credit_hours,
                  raw: c
                }))}
                onEdit={(item: any) => openModal("courses", item.raw)}
                onDelete={(item: any) => confirmDelete("courses", item.id)}
                ar={ar}
                isLoading={isLoading}
              />
            </TabsContent>

            <TabsContent value="resources" className="mt-0 animate-in fade-in duration-300">
              <TableLayout
                headers={[ar ? "العنوان" : "Title", ar ? "المادة" : "Course ID", ar ? "النوع" : "Type"]}
                items={(data.resources || []).map((r: any) => ({
                  id: r.id,
                  col1: r.title,
                  col2: r.course_id,
                  col3: r.type,
                  raw: r
                }))}
                onEdit={(item: any) => openModal("resources", item.raw)}
                onDelete={(item: any) => confirmDelete("resources", item.id)}
                ar={ar}
                isLoading={isLoading}
              />
            </TabsContent>

            <TabsContent value="announcements" className="mt-0 animate-in fade-in duration-300">
              <TableLayout
                headers={[ar ? "العنوان" : "Title", ar ? "الحالة" : "Status", ar ? "تاريخ النشر" : "Date"]}
                items={(data.announcements || []).map((a: any) => {
                  let dateStr = "-";
                  try {
                    dateStr = a.created_at ? new Date(a.created_at).toLocaleDateString('ar-EG') : "-";
                  } catch (e) { dateStr = "-"; }
                  return {
                    id: a.id,
                    col1: ar ? (a.title_ar || "-") : (a.title || "-"),
                    col2: a.is_global ? (ar ? "عام" : "Global") : (ar ? "خاص" : "Specific"),
                    col3: dateStr,
                    raw: a
                  };
                })}
                onEdit={(item: any) => openModal("announcements", item.raw)}
                onDelete={(item: any) => confirmDelete("announcements", item.id)}
                ar={ar}
                isLoading={isLoading}
              />
            </TabsContent>

            <TabsContent value="ads" className="mt-0 animate-in fade-in duration-300">
              <TableLayout
                headers={[ar ? "المعلن" : "Advertiser", ar ? "الموقع" : "Placement", ar ? "الحالة" : "Status"]}
                items={(data.ads || []).map((ad: any) => ({
                  id: ad.id,
                  col1: ad.advertiser_name,
                  col2: ad.placement,
                  col3: new Date(ad.end_date) > new Date() ? (ar ? "نشط" : "Active") : (ar ? "منتهي" : "Expired"),
                  raw: ad
                }))}
                onEdit={(item: any) => openModal("ads", item.raw)}
                onDelete={(item: any) => confirmDelete("ads", item.id)}
                ar={ar}
                isLoading={isLoading}
              />
            </TabsContent>

            <TabsContent value="ai" className="mt-0 animate-in fade-in duration-500">
              <div className="space-y-8">
                {/* Status Bar */}
                <div className={cn(
                  "p-4 rounded-2xl border flex items-center justify-between transition-colors",
                  ollamaStatus.status === "online" ? "bg-emerald-500/5 border-emerald-500/20" : "bg-red-500/5 border-red-500/20"
                )}>
                  <div className="flex items-center gap-3">
                    <div className={cn("w-3 h-3 rounded-full animate-pulse", ollamaStatus.status === "online" ? "bg-emerald-500" : "bg-red-500")} />
                    <div>
                      <p className="font-black text-sm uppercase tracking-wider">
                        Ollama Status: {ollamaStatus.status}
                      </p>
                      <p className="text-xs text-muted-foreground font-bold">
                        {ollamaStatus.status === "online"
                          ? (ar ? `الموديل llama3.1 جاهز للاستخدام` : `Model llama3.1 is ready`)
                          : (ar ? "تأكد من تشغيل Ollama محلياً" : "Ensure Ollama is running locally")}
                      </p>
                    </div>
                  </div>
                  <button onClick={checkOllama} className="p-2 hover:bg-surface rounded-lg transition-colors">
                    <RefreshCw className={cn("w-4 h-4", isAiLoading && "animate-spin")} />
                  </button>
                </div>

                {/* AI Interaction Area */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <div className="space-y-6">
                    <div className="space-y-2">
                      <h4 className="text-lg font-black flex items-center gap-2">
                        <Terminal className="w-5 h-5 text-primary" />
                        {ar ? "اسأل النظام" : "Query the Hub"}
                      </h4>
                      <p className="text-sm text-muted-foreground font-medium">
                        {ar ? "سيقوم النظام بالبحث في بيانات الطلاب، المواد، والمباني لتقديم إجابة دقيقة." : "The system will search students, courses, and buildings data to provide accurate answers."}
                      </p>
                    </div>

                    <form onSubmit={handleAiSearch} className="relative">
                      <textarea
                        value={aiQuery}
                        onChange={(e) => setAiQuery(e.target.value)}
                        placeholder={ar ? "مثلاً: ما هي ساعات مكتب الدكتور وليد؟ أو ما هي متطلبات مادة الميكاترونكس؟" : "e.g., What are Dr. Walid's office hours? or What are the prerequisites for Mechatronics?"}
                        rows={4}
                        className="w-full px-5 py-4 rounded-3xl bg-surface border-2 border-border/50 focus:border-primary/50 outline-none transition-all font-bold resize-none shadow-inner"
                      />
                      <button
                        type="submit"
                        disabled={isAiLoading || !aiQuery.trim()}
                        className="absolute bottom-4 ltr:right-4 rtl:left-4 px-6 py-2.5 bg-primary text-white rounded-xl font-black shadow-lg shadow-primary/20 hover:scale-105 active:scale-95 transition-all disabled:opacity-50 disabled:scale-100"
                      >
                        {isAiLoading ? (ar ? "جاري المعالجة..." : "Processing...") : (ar ? "إرسال" : "Send Query")}
                      </button>
                    </form>

                    {ollamaStatus.status === "offline" && (
                      <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-2xl space-y-2">
                        <div className="flex items-center gap-2 text-amber-600 font-black">
                          <AlertCircle className="w-5 h-5" />
                          <span>{ar ? "تحتاج لتفعيل Ollama" : "Ollama Required"}</span>
                        </div>
                        <code className="block text-xs bg-black/5 p-2 rounded-lg font-mono">
                          ollama run llama3.1:8b
                        </code>
                        <p className="text-xs text-muted-foreground font-bold">
                          {ar ? "تأكد من أن الموديل llama3.1:8b محمل في جهازك." : "Make sure the model llama3.1:8b is pulled in your system."}
                        </p>
                      </div>
                    )}
                  </div>

                  <div className="bg-surface/30 rounded-3xl border border-border/50 p-6 flex flex-col min-h-[400px]">
                    <h4 className="text-lg font-black mb-6 flex items-center gap-2">
                      <Cpu className="w-5 h-5 text-primary" />
                      {ar ? "مخرجات النظام" : "System Output"}
                    </h4>

                    {isAiLoading ? (
                      <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center">
                        <div className="relative">
                          <div className="w-16 h-16 border-4 border-primary/20 border-t-primary rounded-full animate-spin" />
                          <Sparkles className="absolute inset-0 m-auto w-6 h-6 text-primary animate-pulse" />
                        </div>
                        <p className="text-muted-foreground font-black animate-pulse">
                          {ar ? "جاري البحث في قاعدة البيانات وصياغة الرد..." : "Searching database and crafting response..."}
                        </p>
                      </div>
                    ) : aiResult ? (
                      <div className="space-y-6 overflow-y-auto max-h-[500px] pr-2 custom-scrollbar">
                        {aiResult.success ? (
                          <>
                            <div className="space-y-3">
                              <span className="text-[10px] font-black uppercase tracking-widest text-primary/60 px-2 py-1 bg-primary/5 rounded-md">
                                {ar ? "الرد الذكي" : "AI Response"}
                              </span>
                              <div
                                dir={ar ? "rtl" : "ltr"}
                                className={cn(
                                  "text-foreground leading-relaxed font-bold bg-white/50 dark:bg-black/20 p-4 rounded-2xl border border-border/30 whitespace-pre-wrap",
                                  ar ? "text-right" : "text-left"
                                )}
                                style={{ unicodeBidi: "plaintext" }}
                              >
                                {aiResult.answer?.split(/(\s+)/).map((part, i) => {
                                  if (part.match(/^https?:\/\/[^\s/$.?#].[^\s]*$/i)) {
                                    return <a key={i} href={part} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline break-all">{part}</a>;
                                  }
                                  return part;
                                })}
                              </div>
                            </div>

                            {aiResult.context && aiResult.context.length > 0 && (
                              <div className="space-y-3">
                                <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground px-2 py-1 bg-muted/10 rounded-md">
                                  {ar ? "سياق البحث (Supabase)" : "Search Context (Supabase)"}
                                </span>
                                <div className="space-y-2">
                                  {aiResult.context.map((ctx, idx) => (
                                    <div key={idx} className="text-xs font-medium p-3 bg-surface border border-border/40 rounded-xl">
                                      {ctx}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </>
                        ) : (
                          <div className="p-6 text-center space-y-4">
                            <div className="w-16 h-16 bg-red-500/10 text-red-500 rounded-full flex items-center justify-center mx-auto">
                              <AlertCircle className="w-8 h-8" />
                            </div>
                            <h5 className="font-black text-red-500">{ar ? "فشل في العملية" : "Process Failed"}</h5>
                            <p className="text-sm font-bold text-muted-foreground">{aiResult.error}</p>
                            {aiResult.suggestion && (
                              <p className="text-xs bg-red-500/5 p-3 rounded-xl border border-red-500/10 italic">
                                {aiResult.suggestion}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="flex-1 flex flex-col items-center justify-center text-center opacity-40">
                        <Sparkles className="w-12 h-12 mb-4" />
                        <p className="font-black">
                          {ar ? "بانتظار سؤالك..." : "Awaiting your query..."}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="settings" className="mt-0 animate-in fade-in duration-300">
              <div className="space-y-6 max-w-2xl">
                <div className="space-y-2">
                  <label className="text-sm font-bold">{ar ? "اسم التطبيق" : "App Name"}</label>
                  <input type="text" defaultValue="Murshid | BAU Engineering Hub" className="w-full px-4 py-3 rounded-xl bg-surface border border-border focus:ring-2 focus:ring-primary/50 outline-none transition-all font-medium" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold">{ar ? "وصف التطبيق (SEO)" : "App Description"}</label>
                  <textarea rows={3} defaultValue="The ultimate hub for engineering students..." className="w-full px-4 py-3 rounded-xl bg-surface border border-border focus:ring-2 focus:ring-primary/50 outline-none transition-all font-medium" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold">{ar ? "حالة الصيانة" : "Maintenance Mode"}</label>
                  <select className="w-full px-4 py-3 rounded-xl bg-surface border border-border focus:ring-2 focus:ring-primary/50 outline-none transition-all font-medium">
                    <option value="false">{ar ? "مغلق (المنصة تعمل)" : "Off (Platform is live)"}</option>
                    <option value="true">{ar ? "مفعل (المنصة في وضع الصيانة)" : "On (Maintenance Mode)"}</option>
                  </select>
                </div>
                <button onClick={handleSave as any} className="flex items-center justify-center gap-2 px-6 py-3.5 bg-primary text-white rounded-xl font-bold hover:opacity-90 transition-opacity shadow-lg shadow-primary/20 mt-4 w-full sm:w-auto">
                  <Save className="w-5 h-5" />
                  {ar ? "حفظ إعدادات النظام" : "Save Global Settings"}
                </button>

                {/* SQL Migration Helper */}
                <div className="mt-12 p-6 rounded-3xl bg-amber-500/5 border border-amber-500/20 space-y-4">
                  <div className="flex items-center gap-3 text-amber-500">
                    <Database className="w-6 h-6" />
                    <h4 className="font-black">{ar ? "مساعد تحديث قاعدة البيانات (Migration)" : "Database Migration Helper"}</h4>
                  </div>
                  <p className="text-sm font-bold text-muted-foreground leading-relaxed">
                    {ar 
                      ? "إذا ظهرت لك أخطاء عند حفظ المطاعم أو الأماكن الجديدة، فهذا يعني أن قاعدة البيانات بحاجة لتحديث. قم بنسخ الكود التالي وتشغيله في SQL Editor الخاص بـ Supabase."
                      : "If you see errors when saving new restaurants or places, your database needs an update. Copy and run the following code in your Supabase SQL Editor."}
                  </p>
                  <div className="relative group">
                    <pre className="bg-black/40 p-4 rounded-xl text-[10px] font-mono overflow-x-auto border border-white/5 max-h-[250px] no-scrollbar">
{`-- 1. Add missing columns
ALTER TABLE public.recreation_places 
ADD COLUMN IF NOT EXISTS icon_name TEXT,
ADD COLUMN IF NOT EXISTS menu JSONB DEFAULT '[]'::jsonb;

-- 2. Fix Permissions (RLS)
-- If you get an RLS error, run this to make yourself an admin:
-- Replace 'YOUR_EMAIL' with your actual login email.
UPDATE public.profiles 
SET is_admin = true 
WHERE email = 'YOUR_EMAIL';`}
                    </pre>
                    <button 
                      onClick={() => {
                        navigator.clipboard.writeText(`-- 1. Add missing columns\nALTER TABLE public.recreation_places \nADD COLUMN IF NOT EXISTS icon_name TEXT,\nADD COLUMN IF NOT EXISTS menu JSONB DEFAULT '[]'::jsonb;\n\n-- 2. Fix Permissions\nUPDATE public.profiles SET is_admin = true WHERE email = 'YOUR_EMAIL';`);
                        toast.success(ar ? "تم النسخ!" : "Copied to clipboard!");
                      }}
                      className="absolute top-2 ltr:right-2 rtl:left-2 p-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </TabsContent>

          </div>
        </Tabs>
      </div>

      {/* Dynamic Master Modal — Cyber-Glass Edition */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[150] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={closeModal}
              className="absolute inset-0 bg-black/80 backdrop-blur-md"
            />

            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 40 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 40 }}
              className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto cyber-glass border border-primary/20 rounded-[2.5rem] shadow-[0_0_50px_rgba(0,255,255,0.1)] z-10"
              dir="rtl"
            >
              <div className="sticky top-0 flex items-center justify-between p-8 border-b border-white/10 bg-black/40 backdrop-blur-2xl z-20">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-2xl bg-primary/10 border border-primary/20">
                    <Edit className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-black text-glow">
                      {editingItem ? (ar ? "تعديل البيانات" : "Edit Record") : (ar ? "إضافة سجل جديد" : "Add New Record")}
                    </h3>
                    <p className="text-xs text-muted-foreground font-bold uppercase tracking-wider mt-1">
                      System Module: {modalType}
                    </p>
                  </div>
                </div>
                <button
                  onClick={closeModal}
                  className="w-12 h-12 rounded-2xl bg-white/5 hover:bg-white/10 flex items-center justify-center transition-all border border-white/10 active:scale-90"
                >
                  <X className="w-6 h-6 text-white" />
                </button>
              </div>

              <form onSubmit={handleSave} className="p-6 space-y-5">

                {modalType === "professors" && (
                  <>
                    <Input name="name_en" label={ar ? "الاسم (إنجليزي)" : "Name (English)"} defaultValue={editingItem?.name_en} />
                    <Input name="name_ar" label={ar ? "الاسم (عربي)" : "Name (Arabic)"} defaultValue={editingItem?.name_ar} />
                    <Input name="rank_ar" label={ar ? "الرتبة العلمية" : "Academic Rank"} defaultValue={editingItem?.rank_ar} />
                    <Input name="department" label={ar ? "القسم" : "Department"} defaultValue={editingItem?.department} />
                    <Input name="office_hours" label={ar ? "الساعات المكتبية" : "Office Hours"} defaultValue={editingItem?.office_hours} />
                    <Input name="office_number" label={ar ? "رقم المكتب / المبنى" : "Office / Building"} defaultValue={editingItem?.office_number} />
                    <Input name="email" label={ar ? "البريد الإلكتروني" : "Email"} defaultValue={editingItem?.email} />
                    <Input name="teams_link" label={ar ? "رابط Teams" : "Teams Link"} defaultValue={editingItem?.teams_link} />
                  </>
                )}

                {modalType === "buildings" && (
                  <>
                    <Input name="name_en" label={ar ? "اسم المبنى (إنجليزي)" : "Building Name (English)"} defaultValue={editingItem?.name_en} />
                    <Input name="name_ar" label={ar ? "اسم المبنى (عربي)" : "Building Name (Arabic)"} defaultValue={editingItem?.name_ar} />
                    <FileUpload
                      name="image_url"
                      label={ar ? "صورة المبنى" : "Building Image"}
                      folder="buildings"
                      value={uploadedUrls.image_url}
                      onChange={(url) => setUploadedUrls(prev => ({ ...prev, image_url: url }))}
                      ar={ar}
                    />
                    <Input name="map_url" label={ar ? "رابط جوجل ماب" : "Google Maps URL"} defaultValue={editingItem?.map_url} />
                    <div className="flex items-center gap-2 py-4 bg-accent/5 rounded-xl px-4 border border-accent/20">
                      <input
                        type="checkbox"
                        name="is_featured"
                        id="is_featured"
                        defaultChecked={editingItem?.is_featured}
                        className="w-5 h-5 rounded-md border-border bg-surface accent-accent cursor-pointer"
                      />
                      <label htmlFor="is_featured" className="text-sm font-black cursor-pointer text-accent">
                        {ar ? "ظهور في الصفحة الرئيسية (مميز)" : "Show on Home Page (Featured)"}
                      </label>
                    </div>

                    {/* Floor Management Section */}
                    <div className="md:col-span-2 space-y-4 pt-6 border-t border-white/10 mt-4">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-black uppercase tracking-widest text-primary flex items-center gap-2">
                          <Building2 className="w-4 h-4" />
                          {ar ? "إدارة الطوابق والأقسام" : "Floor & Section Management"}
                        </h4>
                        <button
                          type="button"
                          onClick={() => setBuildingFloors([...buildingFloors, { name: "", right: "", left: "" }])}
                          className="px-3 py-1.5 bg-primary/10 text-primary hover:bg-primary/20 rounded-lg text-xs font-bold transition-colors flex items-center gap-1"
                        >
                          <Plus className="w-3 h-3" />
                          {ar ? "إضافة طابق" : "Add Floor"}
                        </button>
                      </div>

                      <div className="space-y-4">
                        {buildingFloors.map((floor, idx) => (
                          <div key={idx} className="p-5 bg-white/5 rounded-3xl border border-white/10 relative group space-y-4">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-black text-primary uppercase tracking-widest">
                                {ar ? `الطابق #${idx + 1}` : `Floor #${idx + 1}`}
                              </span>
                              <button
                                type="button"
                                onClick={() => setBuildingFloors(buildingFloors.filter((_, i) => i !== idx))}
                                className="p-2 text-red-500 hover:bg-red-500/10 rounded-lg transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                              <div className="md:col-span-1">
                                <label className="text-[10px] font-black text-muted-foreground uppercase mb-1 block">
                                  {ar ? "اسم الطابق (مثلاً: الطابق الأول)" : "Floor Name (e.g. 1st Floor)"}
                                </label>
                                <input
                                  value={floor.name}
                                  onChange={(e) => {
                                    const newFloors = [...buildingFloors];
                                    newFloors[idx].name = e.target.value;
                                    setBuildingFloors(newFloors);
                                  }}
                                  placeholder={ar ? "الطابق..." : "Floor..."}
                                  className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-2.5 text-sm font-bold"
                                />
                              </div>
                              <div className="md:col-span-1">
                                <label className="text-[10px] font-black text-emerald-500 uppercase mb-1 block">
                                  {ar ? "الجهة اليمنى" : "Right Side"}
                                </label>
                                <textarea
                                  value={floor.right}
                                  onChange={(e) => {
                                    const newFloors = [...buildingFloors];
                                    newFloors[idx].right = e.target.value;
                                    setBuildingFloors(newFloors);
                                  }}
                                  placeholder={ar ? "ماذا يوجد في اليمين؟" : "What's on the right?"}
                                  rows={2}
                                  className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-2 text-xs font-bold resize-none"
                                />
                              </div>
                              <div className="md:col-span-1">
                                <label className="text-[10px] font-black text-blue-500 uppercase mb-1 block">
                                  {ar ? "الجهة اليسرى" : "Left Side"}
                                </label>
                                <textarea
                                  value={floor.left}
                                  onChange={(e) => {
                                    const newFloors = [...buildingFloors];
                                    newFloors[idx].left = e.target.value;
                                    setBuildingFloors(newFloors);
                                  }}
                                  placeholder={ar ? "ماذا يوجد في اليسار؟" : "What's on the left?"}
                                  rows={2}
                                  className="w-full bg-black/20 border border-white/10 rounded-xl px-4 py-2 text-xs font-bold resize-none"
                                />
                              </div>
                            </div>
                          </div>
                        ))}

                        {buildingFloors.length === 0 && (
                          <div className="py-10 text-center border-2 border-dashed border-white/5 rounded-[2rem] opacity-30">
                            <Building2 className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
                            <p className="text-xs font-bold">{ar ? "لا يوجد طوابق مضافة بعد" : "No floors defined yet"}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </>
                )}

                {modalType === "restaurants" && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input name="name_en" label={ar ? "الاسم (إنجليزي)" : "Name (English)"} defaultValue={editingItem?.name_en} />
                    <Input name="name_ar" label={ar ? "الاسم (عربي)" : "Name (Arabic)"} defaultValue={editingItem?.name_ar} />
                    
                    <div className="md:col-span-2">
                      <div className="space-y-1.5 md:space-y-2">
                        <label className="text-xs md:text-sm font-black text-muted-foreground uppercase tracking-widest">{ar ? "الوصف (إنجليزي)" : "Description (English)"}</label>
                        <textarea name="description_en" defaultValue={editingItem?.description_en} rows={3} className="w-full px-4 py-3 md:py-4 rounded-xl md:rounded-2xl bg-surface border border-border focus:ring-2 focus:ring-primary/50 outline-none transition-all font-bold text-sm md:text-base text-foreground" />
                      </div>
                    </div>
                    <div className="md:col-span-2">
                      <div className="space-y-1.5 md:space-y-2">
                        <label className="text-xs md:text-sm font-black text-muted-foreground uppercase tracking-widest">{ar ? "الوصف (عربي)" : "Description (Arabic)"}</label>
                        <textarea name="description_ar" defaultValue={editingItem?.description_ar} rows={3} className="w-full px-4 py-3 md:py-4 rounded-xl md:rounded-2xl bg-surface border border-border focus:ring-2 focus:ring-primary/50 outline-none transition-all font-bold text-sm md:text-base text-foreground" />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-bold">{ar ? "الفئة" : "Category"}</label>
                      <select name="category" defaultValue={editingItem?.category || "restaurants"} className="w-full px-4 py-3 rounded-xl bg-surface border border-border outline-none">
                        <option value="restaurants">{ar ? "مطاعم" : "Restaurants"}</option>
                        <option value="cafes">{ar ? "كافيهات" : "Cafes"}</option>
                        <option value="sports">{ar ? "رياضة وترفيه" : "Sports"}</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-bold">{ar ? "مستوى السعر" : "Price Level"}</label>
                      <select name="price_level" defaultValue={editingItem?.price_level || 1} className="w-full px-4 py-3 rounded-xl bg-surface border border-border outline-none">
                        <option value={1}>$ (رخيص)</option>
                        <option value={2}>$$ (متوسط)</option>
                        <option value={3}>$$$ (غالي)</option>
                      </select>
                    </div>

                    <Input name="distance_en" label={ar ? "المسافة (إنجليزي)" : "Distance (English)"} defaultValue={editingItem?.distance_en} />
                    <Input name="distance_ar" label={ar ? "المسافة (عربي)" : "Distance (Arabic)"} defaultValue={editingItem?.distance_ar} />
                    
                    <Input name="phone" label={ar ? "رقم الهاتف" : "Phone Number"} defaultValue={editingItem?.phone} />
                    <Input name="map_url" label={ar ? "رابط جوجل ماب" : "Google Maps URL"} defaultValue={editingItem?.map_url} />
                    
                    <div className="md:col-span-2">
                      <Input name="icon_name" label={ar ? "اسم الأيقونة (Lucide)" : "Icon Name (Lucide)"} defaultValue={editingItem?.icon_name || "UtensilsCrossed"} />
                      <p className="text-[10px] text-muted-foreground mt-1">{ar ? "أمثلة: Coffee, Utensils, Dumbbell, Pizza" : "Examples: Coffee, Utensils, Dumbbell, Pizza"}</p>
                    </div>

                    <div className="md:col-span-2">
                      <FileUpload
                        name="image_url"
                        label={ar ? "صورة المكان" : "Place Image"}
                        folder="restaurants"
                        value={uploadedUrls.image_url}
                        onChange={(url) => setUploadedUrls(prev => ({ ...prev, image_url: url }))}
                        ar={ar}
                      />
                    </div>

                    {/* Menu Management Section */}
                    <div className="md:col-span-2 space-y-4 pt-4 border-t border-white/10">
                      <div className="flex items-center justify-between">
                        <h4 className="text-sm font-black uppercase tracking-widest text-primary flex items-center gap-2">
                          <Utensils className="w-4 h-4" />
                          {ar ? "القائمة والأسعار" : "Menu & Prices"}
                        </h4>
                        <button
                          type="button"
                          onClick={() => setMenuItems([...menuItems, { name: "", nameAr: "", price: 0 }])}
                          className="px-3 py-1.5 bg-primary/10 text-primary hover:bg-primary/20 rounded-lg text-xs font-bold transition-colors flex items-center gap-1"
                        >
                          <Plus className="w-3 h-3" />
                          {ar ? "إضافة صنف" : "Add Item"}
                        </button>
                      </div>

                      <div className="space-y-3">
                        {menuItems.map((item, idx) => (
                          <div key={idx} className="grid grid-cols-1 md:grid-cols-12 gap-3 p-4 bg-white/5 rounded-2xl border border-white/5 relative group">
                            <div className="md:col-span-5">
                              <label className="text-[10px] font-black text-muted-foreground uppercase mb-1 block">{ar ? "اسم الصنف (عربي)" : "Item Name (Arabic)"}</label>
                              <input
                                value={item.nameAr}
                                onChange={(e) => {
                                  const newMenu = [...menuItems];
                                  newMenu[idx].nameAr = e.target.value;
                                  setMenuItems(newMenu);
                                }}
                                className="w-full bg-black/20 border border-white/10 rounded-xl px-3 py-2 text-sm font-bold"
                              />
                            </div>
                            <div className="md:col-span-4">
                              <label className="text-[10px] font-black text-muted-foreground uppercase mb-1 block">{ar ? "Name (EN)" : "Name (EN)"}</label>
                              <input
                                value={item.name}
                                onChange={(e) => {
                                  const newMenu = [...menuItems];
                                  newMenu[idx].name = e.target.value;
                                  setMenuItems(newMenu);
                                }}
                                className="w-full bg-black/20 border border-white/10 rounded-xl px-3 py-2 text-sm font-bold"
                              />
                            </div>
                            <div className="md:col-span-2">
                              <label className="text-[10px] font-black text-muted-foreground uppercase mb-1 block">{ar ? "السعر" : "Price"}</label>
                              <input
                                type="number"
                                step="0.01"
                                value={item.price}
                                onChange={(e) => {
                                  const newMenu = [...menuItems];
                                  newMenu[idx].price = parseFloat(e.target.value);
                                  setMenuItems(newMenu);
                                }}
                                className="w-full bg-black/20 border border-white/10 rounded-xl px-3 py-2 text-sm font-bold tabular-nums"
                              />
                            </div>
                            <div className="md:col-span-1 flex items-end justify-center pb-1">
                              <button
                                type="button"
                                onClick={() => setMenuItems(menuItems.filter((_, i) => i !== idx))}
                                className="p-2 text-red-500 hover:bg-red-500/10 rounded-lg transition-colors"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        ))}

                        {menuItems.length === 0 && (
                          <div className="py-8 text-center border-2 border-dashed border-white/5 rounded-2xl opacity-40">
                            <p className="text-xs font-bold">{ar ? "لا يوجد أصناف في القائمة" : "No menu items added yet"}</p>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {modalType === "majors" && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input name="name_en" label={ar ? "اسم التخصص (إنجليزي)" : "Major Name (English)"} defaultValue={editingItem?.name_en} />
                    <Input name="name_ar" label={ar ? "اسم التخصص (عربي)" : "Major Name (Arabic)"} defaultValue={editingItem?.name_ar} />
                    <Input name="price_competitive" label={ar ? "سعر التنافس" : "Competitive Price"} type="number" defaultValue={editingItem?.price_competitive} />
                    <Input name="price_parallel" label={ar ? "سعر الموازي" : "Parallel Price"} type="number" defaultValue={editingItem?.price_parallel} />
                    <FileUpload
                      name="image_url"
                      label={ar ? "أيقونة/صورة التخصص" : "Major Icon/Image"}
                      folder="majors"
                      value={uploadedUrls.image_url}
                      onChange={(url) => setUploadedUrls(prev => ({ ...prev, image_url: url }))}
                      ar={ar}
                    />
                    <FileUpload
                      name="study_plan_url"
                      label={ar ? "ملف الخطة الدراسية (PDF)" : "Study Plan (PDF)"}
                      folder="study-plans"
                      accept="application/pdf"
                      value={uploadedUrls.study_plan_url}
                      onChange={(url) => setUploadedUrls(prev => ({ ...prev, study_plan_url: url }))}
                      ar={ar}
                    />
                  </div>
                )}

                {modalType === "courses" && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input name="id" label={ar ? "معرف المادة (ID)" : "Course ID (Unique)"} defaultValue={editingItem?.id} />
                    <Input name="code" label={ar ? "رمز المادة" : "Course Code"} defaultValue={editingItem?.code} />
                    <Input name="name_en" label={ar ? "اسم المادة (إنجليزي)" : "Course Name (English)"} defaultValue={editingItem?.name_en} />
                    <Input name="name_ar" label={ar ? "اسم المادة (عربي)" : "Course Name (Arabic)"} defaultValue={editingItem?.name_ar} />
                    <Input name="credit_hours" label={ar ? "عدد الساعات" : "Credits"} type="number" defaultValue={editingItem?.credit_hours || 3} />
                    <Input name="department" label={ar ? "القسم" : "Department"} defaultValue={editingItem?.department} />
                    <div className="space-y-2">
                      <label className="text-sm font-bold">{ar ? "الفئة" : "Category"}</label>
                      <select name="category" defaultValue={editingItem?.category || "math"} className="w-full px-4 py-3 md:py-4 rounded-xl md:rounded-2xl bg-surface border border-border outline-none focus:ring-2 focus:ring-primary/50 transition-all font-bold text-sm md:text-base text-foreground appearance-none cursor-pointer">
                        <option value="math">{ar ? "رياضيات" : "Math"}</option>
                        <option value="physics">{ar ? "فيزياء" : "Physics"}</option>
                        <option value="chemistry">{ar ? "كيمياء" : "Chemistry"}</option>
                        <option value="computing">{ar ? "حاسوب" : "Computing"}</option>
                        <option value="support">{ar ? "مواد مساندة" : "Support"}</option>
                        <option value="culture">{ar ? "ثقافة" : "Culture"}</option>
                        <option value="arabic">{ar ? "عربي" : "Arabic"}</option>
                        <option value="skills">{ar ? "مهارات" : "Skills"}</option>
                        <option value="english">{ar ? "إنجليزي" : "English"}</option>
                      </select>
                    </div>
                    <div className="md:col-span-2">
                      <Input name="instructors" label={ar ? "المدرسين (افصل بينهم بـ • أو فاصة)" : "Instructors (Separate with • or comma)"} defaultValue={editingItem?.instructors} />
                    </div>
                  </div>
                )}

                {modalType === "resources" && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input name="id" label={ar ? "معرف الملف (ID)" : "File ID"} defaultValue={editingItem?.id} />
                    <Input name="course_id" label={ar ? "معرف المادة (Course ID)" : "Course ID"} defaultValue={editingItem?.course_id} />
                    <Input name="title" label={ar ? "عنوان الملف" : "Title"} defaultValue={editingItem?.title} />
                    <div className="space-y-2">
                      <label className="text-sm font-bold">{ar ? "النوع" : "Type"}</label>
                      <select name="type" defaultValue={editingItem?.type || "summary"} className="w-full px-4 py-3 md:py-4 rounded-xl md:rounded-2xl bg-surface border border-border outline-none focus:ring-2 focus:ring-primary/50 transition-all font-bold text-sm md:text-base text-foreground appearance-none cursor-pointer">
                        <option value="summary">{ar ? "ملخص" : "Summary"}</option>
                        <option value="book">{ar ? "كتاب" : "Book"}</option>
                        <option value="exam">{ar ? "سنوات" : "Exam"}</option>
                        <option value="video">{ar ? "فيديو" : "Video"}</option>
                      </select>
                    </div>
                    <Input name="uploader" label={ar ? "المرفوع بواسطة" : "Uploader"} defaultValue={editingItem?.uploader || "Admin"} />
                    <Input name="url" label={ar ? "رابط الملف/الفيديو" : "URL"} defaultValue={editingItem?.url} />
                  </div>
                )}

                {modalType === "announcements" && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input name="title_en" label={ar ? "العنوان (إنجليزي)" : "Title (English)"} defaultValue={editingItem?.title_en || editingItem?.title} />
                    <Input name="title_ar" label={ar ? "العنوان (عربي)" : "Title (Arabic)"} defaultValue={editingItem?.title_ar} />
                    <div className="md:col-span-2">
                      <Input name="short_description_en" label={ar ? "وصف قصير (إنجليزي)" : "Short Description (English)"} defaultValue={editingItem?.short_description} />
                      <Input name="short_description_ar" label={ar ? "وصف قصير (عربي)" : "Short Description (Arabic)"} defaultValue={editingItem?.short_description_ar} />
                    </div>
                    <div className="md:col-span-2 space-y-1.5 md:space-y-2">
                      <label className="text-xs md:text-sm font-black text-muted-foreground uppercase tracking-widest">{ar ? "الوصف الكامل (عربي)" : "Full Description (Arabic)"}</label>
                      <textarea name="full_description_ar" defaultValue={editingItem?.full_description_ar} rows={4} className="w-full px-4 py-3 md:py-4 rounded-xl md:rounded-2xl bg-surface border border-border focus:ring-2 focus:ring-primary/50 outline-none transition-all font-bold text-sm md:text-base text-foreground" />
                    </div>
                    <Input name="badge_ar" label={ar ? "الشارة (مثلاً: إعلان، ورشة)" : "Badge (e.g. News, Workshop)"} defaultValue={editingItem?.badge_ar} />
                    <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-4 bg-accent/5 p-4 rounded-2xl border border-accent/10">
                      <Input name="cta_label_en" label={ar ? "نص الزر (إنجليزي)" : "Button Label (English)"} defaultValue={editingItem?.cta_label} />
                      <Input name="cta_label_ar" label={ar ? "نص الزر (عربي)" : "Button Label (Arabic)"} defaultValue={editingItem?.cta_label_ar} />
                      <div className="md:col-span-2">
                        <Input name="cta_link" label={ar ? "رابط الزر (URL)" : "Button Link (URL)"} defaultValue={editingItem?.cta_link} />
                      </div>
                    </div>
                    <FileUpload
                      name="image_url"
                      label={ar ? "صورة الإعلان" : "Announcement Image"}
                      folder="announcements"
                      value={uploadedUrls.image_url}
                      onChange={(url) => setUploadedUrls(prev => ({ ...prev, image_url: url }))}
                      ar={ar}
                    />
                    <div className="space-y-2">
                      <label className="text-sm font-bold">{ar ? "موجه لـ" : "Target Major"}</label>
                      <select name="target_major" defaultValue={editingItem?.target_major || "all"} className="w-full px-4 py-3 rounded-xl bg-surface border border-border">
                        <option value="all">{ar ? "الكل (عام)" : "All (Global)"}</option>
                        {MAJORS.map(m => (
                          <option key={m.id} value={m.id}>{m.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-sm font-bold">{ar ? "عرض للجميع؟" : "Is Global?"}</label>
                      <select name="is_global" defaultValue={editingItem?.is_global?.toString() || "true"} className="w-full px-4 py-3 rounded-xl bg-surface border border-border">
                        <option value="true">{ar ? "نعم" : "Yes"}</option>
                        <option value="false">{ar ? "لا (حسب التخصص)" : "No (Major specific)"}</option>
                      </select>
                    </div>
                  </div>
                )}

                {modalType === "ads" && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Input name="advertiser_name" label={ar ? "اسم المعلن" : "Advertiser"} defaultValue={editingItem?.advertiser_name} />
                    <div className="space-y-2">
                      <label className="text-sm font-bold">{ar ? "موقع الإعلان" : "Placement"}</label>
                      <select name="placement" defaultValue={editingItem?.placement || "top_banner"} className="w-full px-4 py-3 rounded-xl bg-surface border border-border">
                        <option value="top_banner">{ar ? "بانر علوي (الرئيسية)" : "Top Banner (Home)"}</option>
                        <option value="sidebar">{ar ? "جانبي (القائمة)" : "Sidebar (Menu)"}</option>
                        <option value="popup">{ar ? "نافذة منبثقة" : "Popup"}</option>
                        <option value="vault_banner">{ar ? "بانر خزانة المواد" : "Vault Banner"}</option>
                        <option value="majors_sidebar">{ar ? "جانبي صفحات التخصصات" : "Majors Sidebar"}</option>
                      </select>
                    </div>
                    <FileUpload
                      name="banner_url"
                      label={ar ? "صورة البانر" : "Banner Image"}
                      folder="ads"
                      value={uploadedUrls.banner_url}
                      onChange={(url) => setUploadedUrls(prev => ({ ...prev, banner_url: url }))}
                      ar={ar}
                    />
                    <Input name="target_url" label={ar ? "رابط التحويل" : "Target URL"} defaultValue={editingItem?.target_url} />
                    <Input name="end_date" label={ar ? "تاريخ الانتهاء" : "End Date"} type="date" defaultValue={editingItem?.end_date} />
                  </div>
                )}

                <div className="pt-4 flex gap-3 sticky bottom-0 bg-card z-10 pb-2">
                  <button type="submit" disabled={isLoading} className="flex-1 flex items-center justify-center gap-2 px-6 py-3.5 bg-primary text-white rounded-xl font-bold hover:opacity-90 transition-opacity shadow-lg shadow-primary/20 disabled:opacity-50">
                    <Save className="w-5 h-5" />
                    {ar ? (isLoading ? "جاري الحفظ..." : "حفظ التغييرات") : (isLoading ? "Saving..." : "Save Changes")}
                  </button>
                  <button type="button" onClick={closeModal} className="flex-1 px-6 py-3.5 bg-surface-hover text-foreground rounded-xl font-bold hover:bg-neutral-200 dark:hover:bg-neutral-800 transition-colors">
                    {ar ? "إلغاء" : "Cancel"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </motion.div>
  );
}

// Utility components to keep code clean
function Input({ label, name, type = "text", defaultValue }: { label: string, name?: string, type?: string, defaultValue?: any }) {
  return (
    <div className="space-y-1.5 md:space-y-2">
      <label className="text-xs md:text-sm font-black text-muted-foreground uppercase tracking-widest">{label}</label>
      <input
        name={name}
        defaultValue={defaultValue}
        required
        type={type}
        className="w-full px-4 py-3 md:py-4 rounded-xl md:rounded-2xl bg-surface border border-border focus:ring-2 focus:ring-primary/50 outline-none transition-all font-bold text-sm md:text-base text-foreground"
      />
    </div>
  );
}

function TableLayout({ headers, items, onEdit, onDelete, ar, isLoading }: any) {
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Reset to first page when items change (e.g. searching or switching tabs)
  useEffect(() => {
    setCurrentPage(1);
  }, [items.length]);

  if (isLoading) {
    return (
      <div className="py-20 text-center flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
        <p className="text-muted-foreground font-black">{ar ? "جاري التحميل..." : "Loading data..."}</p>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="py-20 text-center border-2 border-dashed border-border rounded-2xl">
        <p className="text-muted-foreground font-black">{ar ? "لا يوجد بيانات حالياً" : "No data available yet"}</p>
      </div>
    );
  }

  const totalPages = Math.ceil(items.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const currentItems = items.slice(startIndex, startIndex + itemsPerPage);

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto rounded-2xl border border-border/50 bg-card shadow-sm">
        <table className="w-full text-sm text-left rtl:text-right">
          <thead className="text-xs text-muted-foreground uppercase bg-surface/80 border-b border-border/50">
            <tr>
              {headers.map((h: string, i: number) => (
                <th key={i} className="px-6 py-5 font-black">{h}</th>
              ))}
              <th className="px-6 py-5 font-black text-center">{ar ? "الإجراءات" : "Actions"}</th>
            </tr>
          </thead>
          <tbody>
            {currentItems.map((item: any) => (
              <tr key={item.id} className="border-b border-border/30 hover:bg-surface/40 transition-colors">
                <td className="px-6 py-4 font-bold text-base">{item.col1}</td>
                <td className="px-6 py-4 font-semibold text-muted-foreground">{item.col2}</td>
                <td className="px-6 py-4 font-semibold text-muted-foreground">{item.col3}</td>
                <td className="px-6 py-4 flex justify-center gap-2">
                  <button onClick={() => onEdit(item)} className="p-2.5 text-blue-500 bg-blue-500/10 hover:bg-blue-500/20 rounded-xl transition-colors"><Edit className="w-4 h-4" /></button>
                  <button onClick={() => onDelete(item)} className="p-2.5 text-red-500 bg-red-500/10 hover:bg-red-500/20 rounded-xl transition-colors"><Trash2 className="w-4 h-4" /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-2 py-4 border-t border-border/30">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-widest">
            {ar 
              ? `عرض ${startIndex + 1} - ${Math.min(startIndex + itemsPerPage, items.length)} من أصل ${items.length}` 
              : `Showing ${startIndex + 1} - ${Math.min(startIndex + itemsPerPage, items.length)} of ${items.length}`}
          </p>
          
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
              className="p-2 rounded-lg bg-surface border border-border disabled:opacity-30 transition-all hover:bg-accent/10"
            >
              <X className={cn("w-4 h-4 rotate-45", ar ? "rotate-[225deg]" : "")} />
            </button>

            <div className="flex items-center gap-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => {
                // Show first, last, and pages around current
                if (page === 1 || page === totalPages || (page >= currentPage - 1 && page <= currentPage + 1)) {
                  return (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={cn(
                        "w-9 h-9 rounded-lg text-xs font-black transition-all",
                        currentPage === page 
                          ? "bg-primary text-white shadow-lg shadow-primary/20" 
                          : "bg-surface border border-border text-muted-foreground hover:border-primary/50"
                      )}
                    >
                      {page}
                    </button>
                  );
                }
                if (page === currentPage - 2 || page === currentPage + 2) {
                  return <span key={page} className="px-1 text-muted-foreground">...</span>;
                }
                return null;
              })}
            </div>

            <button
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
              disabled={currentPage === totalPages}
              className="p-2 rounded-lg bg-surface border border-border disabled:opacity-30 transition-all hover:bg-accent/10"
            >
              <Plus className={cn("w-4 h-4 rotate-45", ar ? "rotate-[-45deg]" : "")} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
