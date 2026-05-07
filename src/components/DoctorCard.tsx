import { memo, useMemo } from "react";
import { motion } from "framer-motion";
import { ExternalLink, GraduationCap, MapPin } from "lucide-react";
import { type FacultyMember } from "@/data/facultyData";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";

interface DoctorCardProps {
  faculty: FacultyMember;
  index: number;
  lang: string;
  isExpanded: boolean;
  onToggle: (id: string) => void;
  onCopy: (email: string) => void;
}

const DoctorCard = memo(function DoctorCard({ faculty: f, index: i, lang, isExpanded, onToggle, onCopy }: DoctorCardProps) {
  const navigate = useNavigate();
  const initials = useMemo(() => f.name
    .split(" ")
    .filter(n => n.length > 2)
    .slice(0, 2)
    .map(n => n[0])
    .join(""), [f.name]);

  return (
    <motion.article
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ y: -5 }}
      className={cn(
        "cyber-card group cursor-pointer border-primary/20 transition-all duration-500",
        isExpanded ? "border-primary shadow-[0_0_30px_rgba(0,255,255,0.2)]" : "hover:border-primary/50"
      )}
      onClick={() => onToggle(f.id)}
    >
      <div className="p-6 relative overflow-hidden">
        {/* Decorative background glow */}
        <div className="absolute -top-10 -right-10 w-24 h-24 bg-primary/10 rounded-full blur-2xl group-hover:bg-primary/20 transition-all" />

        <div className="flex items-center gap-5 relative z-10">
          <div className="h-16 w-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary font-black text-3xl shrink-0 shadow-[inset_0_0_15px_rgba(0,255,255,0.1)] group-hover:scale-105 group-hover:shadow-[0_0_20px_rgba(0,255,255,0.3)] transition-all">
            {initials || "د"}
          </div>
          
          <div className="min-w-0 flex-1">
            <h3 className="font-black text-xl text-white group-hover:text-primary transition-colors leading-tight text-glow">
              {f.name.startsWith("د.") ? f.name : `د. ${f.name}`}
            </h3>
            
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-2">
              {f.rank && (
                <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-white/5 text-primary/80 border border-white/5 uppercase tracking-wider">
                  {f.rank}
                </span>
              )}
              
              {f.buildingId && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/campus-map?id=${f.buildingId}`);
                  }}
                  className="flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-md bg-primary text-white hover:bg-primary/80 transition-all uppercase tracking-wider shadow-lg shadow-primary/20"
                >
                  <MapPin className="h-3 w-3" />
                  {lang === "ar" ? `مبنى ${f.buildingId}` : `Bldg ${f.buildingId}`}
                </button>
              )}
            </div>
          </div>

          <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white/40 transition-all group-hover:bg-primary group-hover:text-white group-hover:border-primary group-hover:shadow-[0_0_15px_rgba(0,255,255,0.4)]">
             <ExternalLink className="w-5 h-5" />
          </div>
        </div>

        <div className="mt-4 pt-4 border-t border-white/5 flex items-center gap-3 relative z-10">
          <GraduationCap className="h-4 w-4 text-primary/60" />
          <p className="text-sm text-muted-foreground font-bold truncate">
            {f.department}
          </p>
        </div>
      </div>
    </motion.article>
  );
});

export default DoctorCard;
