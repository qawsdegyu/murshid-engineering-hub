import { Link, useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, MapPin, Clock, UtensilsCrossed, Coffee, Dumbbell } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  recCategoriesMeta,
  recPlaces,
  priceLevelLabel,
  type RecCategory,
} from "@/data/recreation";
import { usePreferences } from "@/contexts/PreferencesContext";
import { useAuth } from "@/contexts/AuthContext";
import { useState, useEffect } from "react";
import { Edit, Trash2, Plus, X, Save, ImagePlus } from "lucide-react";
import FileUpload from "@/components/FileUpload";
import { toast } from "sonner";
import { supabase } from "@/lib/supabase";
import { Skeleton } from "@/components/ui/skeleton";


const ALLOWED_EMAILS = [
  "mocvskhfssr@gmail.com",
  "mohammedsaqer151@gmail.com"
];

const iconMap = { UtensilsCrossed, Coffee, Dumbbell };
const validCats: RecCategory[] = ["restaurants", "cafes", "sports"];

export default function RecreationCategory() {
  const { category } = useParams();
  const nav = useNavigate();
  const { lang, dir } = usePreferences();
  const { user } = useAuth();

  const isAdmin = user && user.email && ALLOWED_EMAILS.includes(user.email.toLowerCase());
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [uploadedUrls, setUploadedUrls] = useState<{ [key: string]: string }>({});

  const [places, setPlaces] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchPlaces() {
      try {
        setIsLoading(true);
        const { data, error } = await supabase
          .from("recreation_places")
          .select("*")
          .eq("category", category);

        if (error) throw error;

        if (!data || data.length === 0) {
          // Fallback to local
          const filteredLocal = recPlaces.filter(p => p.category === category);
          setPlaces(filteredLocal);
        } else {
          // Map snake_case to UI expectations
          const mapped = data.map(p => ({
            id: p.id,
            nameAr: p.name_ar,
            name: p.name_en,
            descriptionAr: p.description_ar || "لا يوجد وصف متاح حالياً.",
            description: p.description_en || "No description available at the moment.",
            category: p.category,
            priceLevel: p.price_level,
            distanceAr: p.distance_ar,
            distance: p.distance_en,
            imageUrl: p.image_url,
            mapUrl: p.map_url
          }));
          setPlaces(mapped);
        }
      } catch (err) {
        console.error("Error fetching recreation places:", err);
        // Fallback
        const filteredLocal = recPlaces.filter(p => p.category === category);
        setPlaces(filteredLocal);
      } finally {
        setIsLoading(false);
      }
    }
    if (category) fetchPlaces();
  }, [category]);

  const handleEdit = (e: React.MouseEvent, item: any) => {
    e.preventDefault();
    e.stopPropagation();
    setEditingItem(item);
    setUploadedUrls({
      image_url: item.imageUrl || ""
    });
    setIsFormOpen(true);
  };

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();

    try {
      const { error } = await supabase
        .from("recreation_places")
        .delete()
        .eq("id", id);

      if (error) throw error;

      setPlaces(prev => prev.filter(p => p.id !== id));
      toast.success(lang === "ar" ? "تم حذف المكان بنجاح" : "Place deleted successfully");
    } catch (err) {
      toast.error(lang === "ar" ? "فشل الحذف" : "Delete failed");
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.target as HTMLFormElement;
    const formData = new FormData(form);

    const payload = {
      name_en: formData.get("name_en"),
      name_ar: formData.get("name_ar"),
      description_en: formData.get("description_en"),
      description_ar: formData.get("description_ar"),
      distance_en: formData.get("distance_en"),
      distance_ar: formData.get("distance_ar"),
      image_url: formData.get("image_url"),
      price_level: parseInt(formData.get("price_level") as string),
      category: category
    };

    try {
      if (editingItem) {
        const { error } = await supabase
          .from("recreation_places")
          .update(payload)
          .eq("id", editingItem.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("recreation_places")
          .insert([{ ...payload, id: `rec-${Date.now()}` }]);
        if (error) throw error;
      }

      toast.success(lang === "ar" ? "تم حفظ البيانات بنجاح" : "Data saved successfully");
      setIsFormOpen(false);
      setEditingItem(null);
      // Reload page or re-fetch
      window.location.reload();
    } catch (err) {
      toast.error("Error saving data");
    }
  };

  if (!category || !validCats.includes(category as RecCategory)) {
    return (
      <div className="text-center py-20">
        <p className="text-muted-foreground mb-4">
          {lang === "ar" ? "الفئة غير موجودة." : "Category not found."}
        </p>
        <Button onClick={() => nav("/recreation")}>
          {lang === "ar" ? "رجوع" : "Back"}
        </Button>
      </div>
    );
  }

  const cat = category as RecCategory;
  const meta = recCategoriesMeta[cat];
  const Icon = iconMap[meta.icon];

  const sortedPlaces = [...places].sort((a, b) => {
    const score = (s: string) => {
      const n = parseInt(s, 10) || 99;
      return n + (s.includes("walk") || s.includes("مشياً") ? 0 : 100);
    };
    return score(a.distance || "") - score(b.distance || "");
  });

  return (
    <motion.div
      dir={dir}
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ type: "spring", stiffness: 260, damping: 20 }}
      className="font-cairo min-h-screen bg-background w-full overflow-x-hidden pb-20"
    >
      {/* Floating Back Button */}
      <div className="fixed top-28 ltr:left-6 rtl:right-6 z-50">
        <Link
          to="/recreation"
          className="flex items-center justify-center h-12 w-12 rounded-full bg-background/80 backdrop-blur-md border border-border shadow-xl hover:bg-accent hover:text-accent-foreground transition-all duration-300 group"
        >
          <ArrowLeft className={`h-6 w-6 transition-transform group-hover:scale-110 ${dir === "rtl" ? "rotate-180" : ""}`} />
        </Link>
      </div>

      {/* Hero Header Section */}
      <section className="relative w-full h-[35vh] md:h-[45vh] overflow-hidden mb-12">
        <div className={`absolute inset-0 bg-gradient-to-br ${meta.gradient} opacity-90`} />
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage: `linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)`,
            backgroundSize: '40px 40px'
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-transparent" />

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="h-20 w-20 md:h-28 md:w-28 rounded-[2.5rem] bg-white/10 backdrop-blur-xl border border-white/20 shadow-2xl flex items-center justify-center text-white mb-6"
          >
            <Icon className="h-10 w-10 md:h-14 md:w-14" strokeWidth={1.5} />
          </motion.div>
          <h1 className="text-4xl md:text-7xl font-black text-white tracking-tighter drop-shadow-lg font-['Cairo']">
            {lang === "ar" ? meta.labelAr : meta.label}
          </h1>
          <p className="text-white/80 text-lg md:text-xl font-bold mt-4 max-w-2xl drop-shadow-md">
            {lang === "ar" ? meta.blurbAr : meta.blurb}
          </p>
        </div>
      </section>

      {/* Main Listing Area */}
      <div className="max-w-[1600px] mx-auto px-6 md:px-12 lg:px-20">
        <div className="flex items-center justify-between gap-4 mb-10">
          <div className="h-[2px] flex-1 bg-gradient-to-r from-accent/50 to-transparent rounded-full" />
          {isAdmin && (
            <button
              onClick={() => {
                setEditingItem(null);
                setUploadedUrls({});
                setIsFormOpen(true);
              }}
              className="flex items-center gap-3 px-6 py-3 bg-primary text-white rounded-2xl font-black hover:scale-105 active:scale-95 transition-all shadow-xl shadow-primary/20 shrink-0"
            >
              <Plus className="w-5 h-5" />
              {lang === "ar" ? "إضافة مكان جديد" : "Add New Place"}
            </button>
          )}
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {isLoading ? (
            Array(6).fill(0).map((_, i) => (
              <Skeleton key={i} className="h-48 rounded-2xl bg-surface/50" />
            ))
          ) : sortedPlaces.map((p, i) => (
            <motion.div
              key={p.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05, duration: 0.35 }}
              className="relative group/admin"
            >
              <Link
                to={`/recreation/${cat}/${p.id}`}
                className="group block glass rounded-2xl overflow-hidden border border-border hover:border-accent/60 hover:-translate-y-0.5 hover:shadow-elegant transition-all h-full"
              >
                {p.imageUrl && (
                  <div className="h-40 w-full overflow-hidden">
                    <img src={p.imageUrl} alt={p.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" />
                  </div>
                )}
                <div className="p-5">
                  <h3 className="font-bold text-base group-hover:text-accent transition-colors">
                    {lang === "ar" ? p.nameAr : p.name}
                  </h3>
                  <span className="text-xs font-extrabold text-accent bg-accent/10 px-2 py-0.5 rounded-md border border-accent/30 tabular-nums">
                    {priceLevelLabel(p.priceLevel)}
                  </span>
                </div>

                <p className="text-xs text-foreground/75 leading-relaxed line-clamp-2 mb-4">
                  {lang === "ar" ? p.descriptionAr : p.description}
                </p>

                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                    <Clock className="h-3.5 w-3.5 text-accent" />
                    {lang === "ar" ? p.distanceAr : p.distance}
                  </span>
                  <span className="inline-flex items-center gap-1 text-accent font-bold group-hover:gap-2 transition-all">
                    <MapPin className="h-3.5 w-3.5" />
                    <ArrowRight className={`h-3.5 w-3.5 ${dir === "rtl" ? "rotate-180" : ""}`} />
                  </span>
                </div>
              </Link>

              {isAdmin && (
                <div className="absolute top-3 ltr:right-3 rtl:left-3 flex flex-col gap-2 opacity-0 group-hover/admin:opacity-100 transition-opacity z-10">
                  <button
                    onClick={(e) => handleEdit(e, p)}
                    className="w-8 h-8 rounded-lg bg-blue-500/90 hover:bg-blue-600 text-white flex items-center justify-center shadow-md backdrop-blur-sm transition-all hover:scale-110"
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={(e) => handleDelete(e, p.id)}
                    className="w-8 h-8 rounded-lg bg-red-500/90 hover:bg-red-600 text-white flex items-center justify-center shadow-md backdrop-blur-sm transition-all hover:scale-110"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </motion.div>
          ))}
        </div>
      </div>

      {/* Admin Inline Form Modal */}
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
                {editingItem ? (lang === "ar" ? "تعديل المكان" : "Edit Place") : (lang === "ar" ? "إضافة مكان جديد" : "Add New Place")}
              </h3>
              <button onClick={() => setIsFormOpen(false)} className="w-8 h-8 rounded-full bg-surface hover:bg-surface-hover flex items-center justify-center">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-bold">{lang === "ar" ? "الاسم (AR)" : "Name (AR)"}</label>
                  <input name="name_ar" required type="text" defaultValue={editingItem?.nameAr} className="w-full px-4 py-3 rounded-xl bg-surface border border-border" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold">{lang === "ar" ? "الاسم (EN)" : "Name (EN)"}</label>
                  <input name="name_en" required type="text" defaultValue={editingItem?.name} className="w-full px-4 py-3 rounded-xl bg-surface border border-border" />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold">{lang === "ar" ? "الوصف (AR)" : "Description (AR)"}</label>
                <textarea name="description_ar" required rows={2} defaultValue={editingItem?.descriptionAr} className="w-full px-4 py-3 rounded-xl bg-surface border border-border" />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold">{lang === "ar" ? "الوصف (EN)" : "Description (EN)"}</label>
                <textarea name="description_en" required rows={2} defaultValue={editingItem?.description} className="w-full px-4 py-3 rounded-xl bg-surface border border-border" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-bold">{lang === "ar" ? "المسافة (AR)" : "Distance (AR)"}</label>
                  <input name="distance_ar" required type="text" defaultValue={editingItem?.distanceAr} placeholder="مثلا: 5 دقائق مشي" className="w-full px-4 py-3 rounded-xl bg-surface border border-border" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold">{lang === "ar" ? "المسافة (EN)" : "Distance (EN)"}</label>
                  <input name="distance_en" required type="text" defaultValue={editingItem?.distance} placeholder="e.g. 5 min walk" className="w-full px-4 py-3 rounded-xl bg-surface border border-border" />
                </div>
              </div>
              <div className="space-y-2">
                <FileUpload
                  name="image_url"
                  label={lang === "ar" ? "صورة المكان" : "Place Image"}
                  folder="recreation"
                  value={uploadedUrls.image_url}
                  onChange={(url) => setUploadedUrls(prev => ({ ...prev, image_url: url }))}
                  ar={lang === "ar"}
                />
                <input type="hidden" name="image_url" value={uploadedUrls.image_url || ""} />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold">{lang === "ar" ? "مستوى السعر" : "Price Level"}</label>
                <select name="price_level" defaultValue={editingItem?.priceLevel || 1} className="w-full px-4 py-3 rounded-xl bg-surface border border-border">
                  <option value={1}>$ (رخيص)</option>
                  <option value={2}>$$ (متوسط)</option>
                  <option value={3}>$$$ (غالي)</option>
                </select>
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

    </motion.div>
  );
}
