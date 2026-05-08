import { useState, memo, useRef, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard, GraduationCap, BookOpen, Users, Calculator, ShoppingBag, Sparkles, Settings, Menu, X, MapPin, ArrowLeft, ArrowRight, ShieldAlert, Scale
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { usePreferences } from "@/contexts/PreferencesContext";
import { useAuth } from "@/contexts/AuthContext";
import { cn } from "@/lib/utils";
import { LogIn, LogOut, User, Megaphone } from "lucide-react";
import AdSpace from "@/components/AdSpace";
import { PAGE_IMPORTS, prefetchPage } from "@/lib/prefetch";
import { maskEmail } from "@/lib/security";
import { isUserAdmin } from "@/lib/admin";


interface AdSpaceProps {
  placement?: "top_banner" | "sidebar" | "vault_banner" | "majors_sidebar";
  className?: string;
}

interface SidebarProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
}

const Sidebar = memo(({ isOpen, onOpenChange }: SidebarProps) => {
  const { t, dir } = usePreferences();
  const { user, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const activeRef = useRef<HTMLAnchorElement>(null);
  const isRoot = location.pathname === "/";

  // Auto-scroll to active link when menu opens
  useEffect(() => {
    if (isOpen && activeRef.current) {
      const timer = setTimeout(() => {
        activeRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Auto-close menu when route changes
  useEffect(() => {
    onOpenChange(false);
  }, [location.pathname, onOpenChange]);


  const items = [
    { to: "/", icon: LayoutDashboard, label: t.nav.dashboard, end: true, prefetch: PAGE_IMPORTS.Dashboard },
    { to: "/majors", icon: GraduationCap, label: t.nav.majors, prefetch: PAGE_IMPORTS.Majors },
    { to: "/vault", icon: BookOpen, label: t.nav.vault, prefetch: PAGE_IMPORTS.Vault },
    { to: "/instructors", icon: Users, label: t.nav.faculty, prefetch: PAGE_IMPORTS.Faculty },
    { to: "/gpa", icon: Calculator, label: t.nav.gpa, prefetch: PAGE_IMPORTS.GPACalculator },
    { to: "/campus-map", icon: MapPin, label: t.nav.campusMap, prefetch: PAGE_IMPORTS.BuildingsPage },
    { to: "/marketplace", icon: ShoppingBag, label: t.nav.marketplace, prefetch: PAGE_IMPORTS.Marketplace },
    { to: "/recreation", icon: Sparkles, label: t.nav.recreation, prefetch: PAGE_IMPORTS.Recreation },
  ];

  const isActive = (to: string, end?: boolean) =>
    end ? location.pathname === to : location.pathname.startsWith(to);

  const sideClasses = cn(
    "fixed top-0 right-0 z-40 h-[100dvh] transition-all duration-500 [transition-timing-function:cubic-bezier(0.33,1,0.68,1)] flex flex-col shadow-2xl will-change-transform",
    "bg-card/90 backdrop-blur-[20px] border-l border-white/10",
    "w-[60%] md:w-72",
    isOpen ? "translate-x-0" : "translate-x-full",
  );

  return (
    <>
      {/* Backdrop */}
      <div
        className={cn(
          "fixed inset-0 bg-background/60 backdrop-blur-sm z-30 transition-opacity duration-200",
          isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        )}
        onClick={() => onOpenChange(false)}
      />

      <aside className={cn(sideClasses, "border-sidebar-border")}>
        {/* Logo area - Compact Rectangle */}
        <div className="relative p-6 md:p-8 flex flex-col items-center justify-center border-b border-sidebar-border/50 overflow-hidden">
          {/* Background Decorative Glow */}
          <div className="absolute inset-0 bg-gradient-to-b from-accent/5 to-transparent pointer-events-none" />

          <Link
            to="/"
            className="relative h-14 w-32 md:h-16 md:w-40 rounded-2xl bg-white/5 border border-white/10 shadow-xl flex items-center justify-center p-3 backdrop-blur-md hover:bg-white/10 transition-all active:scale-95 group/logo"
            title="Murshid Dashboard"
          >
            <img
              src="/rs.png"
              alt="Murshid Logo"
              className="w-full h-full object-contain drop-shadow-[0_0_15px_rgba(255,255,255,0.15)] group-hover/logo:scale-105 transition-transform"
              loading="eager"
              decoding="async"
            />
          </Link>

          {/* Close button for mobile - moved to top corner */}
          <button
            onClick={() => onOpenChange(false)}
            className="absolute top-4 end-4 md:hidden p-2 rounded-xl hover:bg-accent/10 text-sidebar-foreground transition-colors"
            aria-label="Close Menu"
          >
            <X className="h-6 w-6" />
          </button>
        </div>

        {/* Navigation Content - Maximum vertical space efficiency */}
        <nav className="flex-1 overflow-y-auto scrollbar-hide p-1.5 space-y-1 flex flex-col">
          {items.map((it) => {
            const active = isActive(it.to, it.end);
            return (
              <div key={it.to} className="w-full transition-transform active:scale-95 duration-200">
                <Link
                  to={it.to}
                  ref={active ? activeRef : null}
                  onClick={() => onOpenChange(false)}
                  onMouseEnter={() => prefetchPage(it.prefetch)}
                  className={cn(
                    "group relative flex items-center gap-3 px-3 py-2 rounded-xl transition-all active-press w-full",
                    active
                      ? "gradient-primary text-primary-foreground shadow-md border border-white/20"
                      : "hover:bg-accent/5 text-sidebar-foreground hover:text-accent"
                  )}
                >
                  <it.icon className={cn("h-[20px] w-[20px] shrink-0 transition-colors navy-pop", active ? "text-primary-foreground" : "group-hover:text-accent")} />
                  <span className="font-bold text-sm md:text-base whitespace-nowrap overflow-hidden text-ellipsis navy-pop flex-1">{it.label}</span>
                  {active && <div className={cn("absolute w-1.5 h-6 bg-white rounded-full", dir === "rtl" ? "left-1" : "right-1")} />}
                </Link>
              </div>
            );
          })}
        </nav>

        {/* Sidebar Ad Slot - Only shows if an active ad exists */}
        <div className="px-2 mb-2">
          <AdSpace placement="sidebar" className="py-0" />
        </div>

        {/* Bottom actions - Minimalist */}
        <div className="p-2 pb-6 md:pb-2 border-t border-sidebar-border/50 space-y-1">
          {user ? (
            <div className="space-y-1">
              <div className="px-2 py-1 flex items-center gap-2 text-[10px] font-bold text-accent uppercase tracking-widest opacity-80 overflow-hidden">
                <User className="h-3 w-3" />
                <span className="truncate">{maskEmail(user.email)}</span>
              </div>
              <button
                onClick={async () => {
                  await signOut();
                  onOpenChange(false);
                  navigate("/auth");
                }}
                className="flex items-center gap-2 px-2 py-1.5 rounded-lg transition-all w-full hover:bg-red-500/10 text-red-400 hover:text-red-300"
              >
                <LogOut className="h-[18px] w-[18px] shrink-0" />
                <span className="font-bold text-sm whitespace-nowrap">{t.nav.logout}</span>
              </button>
            </div>
          ) : (
            <Link
              to="/auth"
              onClick={() => onOpenChange(false)}
              className={cn(
                "flex items-center gap-2 px-2 py-1.5 rounded-lg transition-all w-full",
                isActive("/auth")
                  ? "gradient-primary text-primary-foreground shadow-sm border border-white/20"
                  : "hover:bg-accent/5 text-sidebar-foreground hover:text-accent"
              )}
            >
              <LogIn className="h-[18px] w-[18px] shrink-0" />
              <span className="font-bold text-sm whitespace-nowrap">Login</span>
            </Link>
          )}

          <Link
            to="/settings"
            onClick={() => onOpenChange(false)}
            className={cn(
              "flex items-center gap-2 px-2 py-1.5 rounded-lg transition-all w-full",
              isActive("/settings")
                ? "gradient-primary text-primary-foreground shadow-sm border border-white/20"
                : "hover:bg-accent/5 text-sidebar-foreground hover:text-accent"
            )}
          >
            <Settings className="h-[18px] w-[18px] shrink-0 navy-pop" />
            <span className="font-bold text-sm whitespace-nowrap navy-pop">{t.nav.settings}</span>
          </Link>
          {isUserAdmin(user?.email) && (
            <Link
              to="/admin"
              onClick={() => onOpenChange(false)}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-xl transition-all w-full",
                isActive("/admin")
                  ? "gradient-primary text-primary-foreground shadow-sm border border-white/20"
                  : "hover:bg-red-500/10 text-sidebar-foreground hover:text-red-500"
              )}
            >
              <ShieldAlert className={cn("h-[20px] w-[20px] shrink-0 navy-pop")} />
              <span className="font-bold text-sm md:text-base whitespace-nowrap navy-pop flex-1">{dir === "rtl" ? "لوحة المسؤول" : "Admin Panel"}</span>
            </Link>
          )}
        </div>
      </aside>
    </>
  );
});

Sidebar.displayName = "Sidebar";

export default Sidebar;
