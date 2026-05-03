import { m } from "framer-motion";
import { Link } from "react-router-dom";
import { ComponentType, SVGProps } from "react";
import { prefetchPage } from "@/lib/prefetch";

type QuickLinkProps = {
  to: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  label: string;
  prefetch?: () => Promise<any>;
};

export default function QuickLinkCard({ to, icon: Icon, label, prefetch }: QuickLinkProps) {
  return (
    <m.div
      whileHover={{ y: -8, scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      className="flex flex-col items-center"
    >
      <Link
        to={to}
        onMouseEnter={() => prefetch && prefetchPage(prefetch)}
        className="group flex flex-col items-center gap-3"
      >
        {/* Circle container */}
        <div className="w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28 lg:w-32 lg:h-32 xl:w-36 xl:h-36 rounded-full bg-surface/80 flex items-center justify-center transition-all duration-500 group-hover:bg-accent group-hover:text-accent-foreground group-hover:shadow-[0_0_40px_hsl(var(--accent)/0.4)] border-2 border-border/50 shadow-lg isolation-isolate group-active:scale-90">
          <Icon className="w-9 h-9 sm:w-11 sm:h-11 md:w-13 md:h-13 lg:w-16 lg:h-16 xl:w-18 xl:h-18 text-foreground transition-transform duration-500 group-hover:scale-110 pointer-events-none" strokeWidth={1.5} />
        </div>
        {/* Label */}
        <span className="text-[11px] font-black text-content sm:text-xs md:text-sm lg:text-base xl:text-lg text-center leading-tight max-w-[90px] sm:max-w-[100px] md:max-w-[120px] lg:max-w-[140px] xl:max-w-[160px] line-clamp-2 break-words pointer-events-none transition-colors group-hover:text-accent">
          {label}
        </span>
      </Link>
    </m.div>
  );
}
