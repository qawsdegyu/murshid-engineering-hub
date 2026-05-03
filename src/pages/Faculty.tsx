import { useMemo, useState, memo, useCallback, useDeferredValue, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Users, Search, GraduationCap, X } from "lucide-react";
import { toast } from "sonner";
import PageHeader from "@/components/PageHeader";
import DoctorCard from "@/components/DoctorCard";
import { Input } from "@/components/ui/input";
import { facultyList } from "@/data/facultyData";
import { usePreferences } from "@/contexts/PreferencesContext";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import DoctorDetailModal from "@/components/DoctorDetailModal";
import { supabase } from "@/lib/supabase";
import { Edit, Trash2, Plus, Save } from "lucide-react";

// Allowed admin emails
const ALLOWED_EMAILS = [
  "mocvskhfssr@gmail.com",
  "mohammedsaqer151@gmail.com"
];

/* ─── Faculty Page ─── */

const Faculty = memo(function Faculty() {
  const { t, lang } = usePreferences();
  const { user } = useAuth();
  const [query, setQuery] = useState("");
  const [dept, setDept] = useState<string>("all");
  const [isGrouped, setIsGrouped] = useState(true);
  const [expandedDoctorId, setExpandedDoctorId] = useState<string | null>(null);
  const [professors, setProfessors] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Admin State
  const isAdmin = user && user.email && ALLOWED_EMAILS.includes(user.email.toLowerCase());
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingDoc, setEditingDoc] = useState<any>(null);

  // Fetch Professors from Supabase
  useEffect(() => {
    const fetchProfessors = async () => {
      setIsLoading(true);
      const { data, error } = await supabase
        .from("professors")
        .select("*")
        .order("name_ar", { ascending: true });

      if (error) {
        console.error("Error fetching professors:", error);
        toast.error(lang === "ar" ? "فشل في جلب بيانات الدكاترة" : "Failed to load professors");
      } else {
        // Map data to match the expected structure in components
        const mappedData = (data || []).map(p => ({
          ...p,
          name: lang === "ar" ? (p.name_ar || p.name_en) : (p.name_en || p.name_ar),
          rank: lang === "ar" ? (p.rank_ar || p.rank) : (p.rank || p.rank_ar),
          hours: p.office_hours || p.officeHours || "-",
          email: p.email || "-",
          profileUrl: p.profile_url,
          buildingId: p.building_id
        }));
        setProfessors(mappedData);
      }
      setIsLoading(false);
    };

    fetchProfessors();
  }, [lang]);

  // Defer the filtered list to prevent typing lag
  const deferredQuery = useDeferredValue(query);
  const deferredDept = useDeferredValue(dept);

  const departmentsList = useMemo(() => {
    const depts = new Set(professors?.map(f => f.department) || []);
    return Array.from(depts).filter(Boolean).sort();
  }, [professors]);

  const filtered = useMemo(() => {
    const q = deferredQuery.toLowerCase().trim();
    const list = professors.filter(f => {
      const matchesQ = !q ||
        f.name.toLowerCase().includes(q) ||
        (f.department && f.department.toLowerCase().includes(q)) ||
        (f.email && f.email.toLowerCase().includes(q));
      const matchesD = deferredDept === "all" || f.department === deferredDept;
      return matchesQ && matchesD;
    });

    const seen = new Set();
    return list.filter(f => {
      const key = f.id || f.email || f.name;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [deferredQuery, deferredDept, professors]);

  const copy = useCallback((text: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    toast.success(lang === "ar" ? "تم نسخ البريد الإلكتروني" : "Email copied to clipboard");
  }, [lang]);

  const toggleExpand = useCallback((id: string) => {
    setExpandedDoctorId(prev => (prev === id ? null : id));
  }, []);

  const selectedDoctor = useMemo(() => {
    return professors.find(f => f.id === expandedDoctorId) || null;
  }, [expandedDoctorId, professors]);

  const handleEdit = useCallback((e: React.MouseEvent, doc: any) => {
    e.stopPropagation();
    setEditingDoc(doc);
    setIsFormOpen(true);
  }, []);

  const handleDelete = useCallback(async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!confirm(lang === "ar" ? "هل أنت متأكد من الحذف؟" : "Are you sure you want to delete?")) return;

    const { error } = await supabase.from("professors").delete().eq("id", id);
    if (error) {
      toast.error(lang === "ar" ? "فشل الحذف" : "Delete failed");
    } else {
      toast.success(lang === "ar" ? "تم حذف الدكتور بنجاح" : "Professor deleted successfully");
      setProfessors(prev => prev.filter(p => p.id !== id));
    }
  }, [lang]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    // For now, redirect to Admin Dashboard to avoid duplicate logic, or we can implement it here.
    toast.info(lang === "ar" ? "يرجى استخدام لوحة التحكم الرئيسية لإضافة أو تعديل البيانات" : "Please use the Master Admin Dashboard to add or edit records.");
    setIsFormOpen(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ type: "spring", stiffness: 260, damping: 20 }}
      className="max-w-[1440px] mx-auto px-4 md:px-8 pt-28 pb-10"
    >
      <PageHeader
        title={t.faculty.title}
        subtitle={lang === "ar" ? "دليل أعضاء الهيئة التدريسية في كلية الهندسة التكنولوجية" : "FET/Polytechnic Faculty Directory"}
        icon={<Users className="h-6 w-6" />}
      />

      {/* Search + filters + Admin Add */}
      <div className="space-y-6 mb-10">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative group flex-1">
            <Search className="absolute top-1/2 -translate-y-1/2 ltr:left-4 rtl:right-4 h-5 w-5 text-muted-foreground group-focus-within:text-accent transition-colors" />
            <Input
              value={query}
              onChange={e => setQuery(e.target.value)}
              placeholder={lang === "ar" ? "ابحث عن دكتور أو قسم..." : "Search for a doctor or department..."}
              className="ltr:pl-12 rtl:pr-12 h-14 bg-surface/50 border-border rounded-2xl text-lg backdrop-blur-xl focus:ring-accent transition-all w-full"
            />
          </div>
          {isAdmin && (
            <button
              onClick={() => { setEditingDoc(null); setIsFormOpen(true); }}
              className="h-14 px-6 bg-primary text-white rounded-2xl font-black flex items-center justify-center gap-2 hover:bg-primary/90 transition-colors shadow-lg shadow-primary/20 shrink-0"
            >
              <Plus className="w-5 h-5" />
              {lang === "ar" ? "إضافة دكتور" : "Add Professor"}
            </button>
          )}
        </div>

        <div className="flex flex-wrap justify-center gap-2">
          <button
            onClick={() => setDept("all")}
            className={cn(
              "px-5 py-2.5 rounded-2xl text-xs md:text-sm font-black transition-all",
              dept === "all"
                ? "bg-accent text-accent-foreground shadow-lg shadow-accent/20"
                : "bg-surface/50 border border-border hover:bg-surface/80"
            )}
          >
            {t.faculty.all}
          </button>
          {departmentsList?.map(d => (
            <button
              key={d}
              onClick={() => setDept(d)}
              className={cn(
                "px-5 py-2.5 rounded-2xl text-xs md:text-sm font-black transition-all",
                dept === d
                  ? "bg-accent text-accent-foreground shadow-lg shadow-accent/20"
                  : "bg-surface/50 border border-border hover:bg-surface/80"
              )}
            >
              {d}
            </button>
          ))}
        </div>

      </div>

      {/* Grid */}
      <motion.div
        layout
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
      >
        <AnimatePresence mode="popLayout">
          {filtered?.map((f, i) => (
            <div key={f.id} className="relative group/admin">
              <DoctorCard
                faculty={f}
                index={i}
                lang={lang}
                isExpanded={expandedDoctorId === f.id}
                onToggle={toggleExpand}
                onCopy={copy}
              />
              {isAdmin && (
                <div className="absolute top-4 ltr:right-4 rtl:left-4 flex items-center gap-2 opacity-0 group-hover/admin:opacity-100 transition-opacity z-10">
                  <button
                    onClick={(e) => handleEdit(e, f)}
                    className="w-9 h-9 rounded-xl bg-blue-500/90 hover:bg-blue-600 text-white flex items-center justify-center shadow-lg backdrop-blur-sm transition-all hover:scale-110"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={(e) => handleDelete(e, f.id)}
                    className="w-9 h-9 rounded-xl bg-red-500/90 hover:bg-red-600 text-white flex items-center justify-center shadow-lg backdrop-blur-sm transition-all hover:scale-110"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </AnimatePresence>
      </motion.div>

      {filtered.length === 0 && (
        <div className="text-center py-24 bg-surface/30 rounded-3xl border border-dashed border-border">
          <GraduationCap className="h-16 w-16 text-content/20 mx-auto mb-4" />
          <p className="text-xl font-bold text-content/40">
            {lang === "ar" ? "لا يوجد بيانات تواصل حالياً لهذا الاسم" : "No contact information available for this name"}
          </p>
        </div>
      )}

      <AnimatePresence>
        {selectedDoctor && (
          <DoctorDetailModal
            faculty={selectedDoctor}
            isOpen={!!selectedDoctor}
            onClose={() => setExpandedDoctorId(null)}
            lang={lang}
            onCopy={copy}
          />
        )}
      </AnimatePresence>

      {/* Admin Inline Form Modal */}
      <AnimatePresence>
        {isFormOpen && (
          <div className="fixed inset-0 z-[200] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setIsFormOpen(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 10 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 10 }}
              className="relative w-full max-w-lg bg-card border border-border/50 rounded-3xl shadow-2xl z-10"
            >
              <div className="flex items-center justify-between p-6 border-b border-border/50 bg-surface/90 rounded-t-3xl">
                <h3 className="text-xl font-black">
                  {editingDoc ? (lang === "ar" ? "تعديل الدكتور" : "Edit Professor") : (lang === "ar" ? "إضافة دكتور جديد" : "Add New Professor")}
                </h3>
                <button onClick={() => setIsFormOpen(false)} className="w-8 h-8 rounded-full bg-surface hover:bg-surface-hover flex items-center justify-center">
                  <X className="w-5 h-5" />
                </button>
              </div>
              <form onSubmit={handleSave} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                <div className="space-y-2">
                  <label className="text-sm font-bold">{lang === "ar" ? "اسم الدكتور" : "Name"}</label>
                  <input required type="text" defaultValue={editingDoc?.name} className="w-full px-4 py-3 rounded-xl bg-surface border border-border" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold">{lang === "ar" ? "القسم" : "Department"}</label>
                  <input required type="text" defaultValue={editingDoc?.department} className="w-full px-4 py-3 rounded-xl bg-surface border border-border" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold">{lang === "ar" ? "الساعات المكتبية" : "Office Hours"}</label>
                  <input type="text" defaultValue={editingDoc?.hours} className="w-full px-4 py-3 rounded-xl bg-surface border border-border" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold">{lang === "ar" ? "البريد الإلكتروني / تيمز" : "Email / Teams"}</label>
                  <input type="email" defaultValue={editingDoc?.email} className="w-full px-4 py-3 rounded-xl bg-surface border border-border" />
                </div>
                <div className="pt-4">
                  <button type="submit" className="w-full flex items-center justify-center gap-2 px-6 py-3.5 bg-primary text-white rounded-xl font-bold shadow-lg shadow-primary/20">
                    <Save className="w-5 h-5" />
                    {lang === "ar" ? "حفظ" : "Save"}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </motion.div>
  );
});

export default Faculty;
