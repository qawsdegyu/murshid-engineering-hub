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
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      whileHover={{ scale: 1.02, transition: { duration: 0.2 } }}
      className={cn(
        "group relative overflow-hidden bg-card/40 border border-border/60 backdrop-blur-2xl rounded-2xl transition-all duration-500 h-fit shadow-md hover:shadow-2xl cursor-pointer",
        isExpanded ? "ring-2 ring-accent/30 shadow-2xl" : "hover:border-accent/30 hover:bg-card/60"
      )}
      onClick={() => onToggle(f.id)}
    >
      <div className="p-6">
        <div className="flex items-center gap-5">
          <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-primary/20 to-accent/20 border border-accent/20 flex items-center justify-center text-accent font-black text-3xl shrink-0 shadow-lg group-hover:scale-105 transition-transform">
            {initials || "د"}
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-black text-xl text-foreground group-hover:text-accent transition-colors leading-tight">
              {f.name.startsWith("د.") ? f.name : `د. ${f.name}`}
            </h3>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1">
              {f.rank && (
                <span className="text-[10px] font-black px-2 py-0.5 rounded-md bg-accent/10 text-accent uppercase tracking-wider">
                  {f.rank}
                </span>
              )}
              {f.buildingId && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/campus-map?id=${f.buildingId}`);
                  }}
                  className="flex items-center gap-1 text-[10px] font-black px-2 py-0.5 rounded-md bg-primary/10 text-primary hover:bg-primary hover:text-primary-foreground transition-all uppercase tracking-wider border border-primary/20 navy-pop"
                >
                  <MapPin className="h-3 w-3" />
                  {lang === "ar" ? `مبنى ${f.buildingId}` : `Bldg ${f.buildingId}`}
                </button>
              )}
              <div className="flex items-center gap-1.5">
                <GraduationCap className="h-4 w-4 text-muted-foreground" />
                <p className="text-sm text-muted-foreground font-bold">
                  {f.department}
                </p>
              </div>
            </div>
          </div>
          <div className="w-9 h-9 rounded-xl bg-accent/10 flex items-center justify-center text-accent transition-all group-hover:bg-accent group-hover:text-white group-hover:shadow-lg group-hover:shadow-accent/20">
             <ExternalLink className="w-4 h-4" />
          </div>
        </div>
      </div>
      <div className="absolute top-0 -inset-full h-full w-1/2 z-5 block transform -skew-x-12 bg-gradient-to-r from-transparent to-white/10 opacity-0 group-hover:opacity-40 group-hover:animate-shine pointer-events-none" />
    </motion.article>
  );
});

export default DoctorCard;
