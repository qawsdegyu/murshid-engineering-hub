import React, { useState, useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { motion } from "framer-motion";
import * as LucideIcons from "lucide-react";
import {
  ArrowLeft, MapPin, Clock, Phone, Navigation, ImagePlus,
  UtensilsCrossed, Coffee, Dumbbell, ListOrdered,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  recCategoriesMeta,
  recPlaces,
  priceLevelLabel,
  type RecCategory,
} from "@/data/recreation";
import { usePreferences } from "@/contexts/PreferencesContext";
import { supabase } from "@/lib/supabase";
import { Skeleton } from "@/components/ui/skeleton";

const iconMap: any = { UtensilsCrossed, Coffee, Dumbbell };

const LucideIcon = ({ name, ...props }: { name: string; [key: string]: any }) => {
  const Icon = (LucideIcons as any)[name] || (LucideIcons as any)[name.charAt(0).toUpperCase() + name.slice(1)] || HelpCircle;
  return <Icon {...props} />;
};

const { HelpCircle } = LucideIcons;

export default function RecreationDetail() {
  const { category, placeId } = useParams();
  const nav = useNavigate();
  const { lang, dir } = usePreferences();

  const [place, setPlace] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchPlace() {
      try {
        setIsLoading(true);
        // Try fetching from Supabase first
        const { data, error } = await supabase
          .from("recreation_places")
          .select("*")
          .eq("id", placeId)
          .single();

        if (error || !data) {
          // Fallback to local data
          const localPlace = recPlaces.find(p => p.id === placeId && p.category === category);
          if (localPlace) {
            setPlace(localPlace);
          }
        } else {
          // Map snake_case to UI expectations
          setPlace({
            id: data.id,
            category: data.category,
            name: data.name_en,
            nameAr: data.name_ar,
            description: data.description_en,
            descriptionAr: data.description_ar,
            distance: data.distance_en,
            distanceAr: data.distance_ar,
            priceLevel: data.price_level,
            phone: data.phone,
            mapsUrl: data.map_url,
            imageUrl: data.image_url,
            iconName: data.icon_name,
            menu: data.menu || []
          });
        }
      } catch (err) {
        console.error("Error fetching place:", err);
        const localPlace = recPlaces.find(p => p.id === placeId && p.category === category);
        setPlace(localPlace);
      } finally {
        setIsLoading(false);
      }
    }

    if (placeId) fetchPlace();
  }, [placeId, category]);

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-20 space-y-8">
        <Skeleton className="h-[40vh] w-full rounded-3xl" />
        <Skeleton className="h-12 w-2/3" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (!place) {
    return (
      <div className="text-center py-20">
        <p className="text-muted-foreground mb-4">
          {lang === "ar" ? "المكان غير موجود." : "Place not found."}
        </p>
        <Button onClick={() => nav("/recreation")}>
          {lang === "ar" ? "رجوع" : "Back"}
        </Button>
      </div>
    );
  }

  const meta = recCategoriesMeta[place.category as RecCategory];
  const Icon = iconMap[meta.icon];
  const name = lang === "ar" ? place.nameAr : place.name;
  const desc = lang === "ar" ? place.descriptionAr : place.description;
  const dist = lang === "ar" ? place.distanceAr : place.distance;
  const iconName = place.iconName || meta.icon;

  return (
    <motion.div
      dir={dir}
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ type: "spring", stiffness: 260, damping: 20 }}
      className="font-cairo min-h-screen bg-background w-full px-0 pt-16 md:pt-20 pb-12 overflow-x-hidden"
    >
      <div className="fixed top-28 ltr:left-6 rtl:right-6 z-50">
        <Link
          to={`/recreation/${place.category}`}
          className="flex items-center justify-center h-12 w-12 rounded-full bg-background/80 backdrop-blur-md border border-border shadow-xl hover:bg-accent hover:text-accent-foreground transition-all duration-300 group"
        >
          <ArrowLeft className={`h-6 w-6 transition-transform group-hover:scale-110 ${dir === "rtl" ? "rotate-180" : ""}`} />
        </Link>
      </div>

      {/* HERO */}
      <motion.section
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="relative w-full h-[40vh] md:h-[60vh] overflow-hidden shadow-elegant mb-8"
      >
        {place.imageUrl ? (
          <img src={place.imageUrl} alt={name} className="w-full h-full object-cover" />
        ) : (
          <div className={`relative w-full h-full bg-gradient-to-br ${meta.gradient}`}>
            <div
              className="absolute inset-0 opacity-25"
              style={{
                backgroundImage: `linear-gradient(to right, rgba(255,255,255,0.35) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.35) 1px, transparent 1px)`,
                backgroundSize: "40px 40px",
              }}
            />
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-black/20" />
        
        {/* Floating Category Icon - This is the "Shortcuts Icon" the user might be referring to */}
        <div className={`absolute bottom-8 ltr:left-8 rtl:right-8 h-16 w-16 md:h-24 md:w-24 rounded-2xl bg-white/10 backdrop-blur-xl grid place-items-center text-white shadow-2xl border border-white/20 ring-4 ring-white/10`}>
          <LucideIcon name={iconName} className="h-8 w-8 md:h-12 md:w-12" strokeWidth={1.5} />
        </div>
      </motion.section>

      {/* Main Content Wrap */}
      <div className="max-w-[1600px] mx-auto px-6 md:px-12 lg:px-20">
        {/* TITLE + meta */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.5 }}
          className="mb-10"
        >
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-6">
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-black text-foreground tracking-tighter leading-tight font-['Cairo']">
              {name}
            </h1>
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-accent/10 text-accent border border-accent/20 font-black text-sm md:text-base">
                <Clock className="h-4 w-4 md:h-5 md:w-5" /> {dist}
              </span>
              <span className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-secondary/20 text-foreground font-black text-sm md:text-base tabular-nums">
                {priceLevelLabel(place.priceLevel)}
              </span>
            </div>
          </div>
          <p className="text-lg md:text-xl lg:text-2xl leading-relaxed text-muted-foreground font-medium max-w-4xl opacity-90">{desc}</p>
        </motion.div>

      {/* CONTENT GRID */}
      <div className="grid lg:grid-cols-3 gap-6 sm:gap-8">
        {/* Menu / Services */}
        <motion.section
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.4 }}
          className="order-2 lg:order-1 lg:col-span-2 bg-card border border-border rounded-2xl p-5 sm:p-6 shadow-sm"
        >
          <h2 className="text-lg sm:text-xl md:text-2xl font-black flex items-center gap-2 mb-5 text-foreground">
            <ListOrdered className="h-5 w-5 sm:h-6 sm:w-6 text-accent" />
            {lang === "ar" ? "القائمة والأسعار" : "Menu & Prices"}
          </h2>
          <ul className="divide-y divide-border/40">
            {place.menu.map((item, i) => (
              <motion.li
                key={item.name}
                initial={{ opacity: 0, x: -6 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.2 + i * 0.04 }}
                className="flex items-center justify-between gap-4 py-3 sm:py-4"
              >
                <span className="text-base sm:text-lg font-bold text-foreground flex-1 min-w-0">
                  {lang === "ar" ? (item.nameAr || item.name) : (item.name || item.nameAr)}
                </span>
                <span className="text-base sm:text-lg font-black text-accent tabular-nums shrink-0 bg-accent/5 px-2 py-1 rounded-md" dir="ltr">
                  {item.price.toFixed(2)} {lang === "ar" ? "د.أ" : "JOD"}
                </span>
              </motion.li>
            ))}
          </ul>
        </motion.section>

        {/* Quick contact + Maps */}
        <motion.aside
          initial={{ opacity: 0, x: dir === "rtl" ? -16 : 16 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2, duration: 0.4 }}
          className="order-1 lg:order-2 bg-card rounded-2xl p-5 sm:p-6 self-start border-2 border-accent/20 space-y-4 shadow-sm"
        >
          <h2 className="text-sm sm:text-base uppercase tracking-wider font-black text-muted-foreground mb-3">
            {lang === "ar" ? "تواصل وموقع" : "Contact & Location"}
          </h2>

          <Button
            asChild
            className="w-full h-12 sm:h-14 bg-accent hover:bg-accent/90 text-accent-foreground font-black text-base sm:text-lg shadow-lg shadow-accent/20 transition-all rounded-xl"
          >
            <a href={`tel:${place.phone}`} className="flex items-center justify-center">
              <Phone className="h-5 w-5 sm:h-6 sm:w-6 mx-2" />
              <span dir="ltr" className="tabular-nums tracking-wider">
                {place.phone}
              </span>
            </a>
          </Button>

          <Button
            asChild
            variant="outline"
            className="w-full h-12 sm:h-14 border-2 border-accent/30 hover:border-accent hover:bg-accent/10 text-foreground font-bold text-sm sm:text-base transition-all rounded-xl"
          >
            <a href={place.mapsUrl} target="_blank" rel="noopener noreferrer" className="flex items-center justify-center">
              <Navigation className="h-4 w-4 sm:h-5 sm:w-5 mx-2 text-accent" />
              {lang === "ar" ? "الاتجاهات على Google Maps" : "Directions on Google Maps"}
            </a>
          </Button>

          <div className="flex items-start gap-2.5 text-xs sm:text-sm font-medium text-muted-foreground pt-4 border-t border-border mt-2">
            <MapPin className="h-5 w-5 text-accent shrink-0 mt-0.5" />
            <span className="leading-relaxed">
              {lang === "ar"
                ? "بالقرب من كلية الهندسة التكنولوجية (البوليتكنك)، ماركا – عمّان، الأردن."
                : "Near the Faculty of Engineering Technology (Polytechnic), Marka – Amman, Jordan."}
            </span>
          </div>
        </motion.aside>
        </div>
      </div>
    </motion.div>
  );
}
