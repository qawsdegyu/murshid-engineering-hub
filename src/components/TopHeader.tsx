import { memo, useState, useRef } from "react";
import { Menu, X } from "lucide-react";
import { usePreferences } from "@/contexts/PreferencesContext";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";

interface TopHeaderProps {
  onMenuToggle: () => void;
  isMenuOpen: boolean;
}

const TopHeader = memo(({ onMenuToggle, isMenuOpen }: TopHeaderProps) => {
  const { dir } = usePreferences();
  const isDragging = useRef(false);

  // Persistence logic for Menu button position
  const [position, setPosition] = useState(() => {
    try {
      const saved = localStorage.getItem("murshid_menu_pos");
      return saved ? JSON.parse(saved) : { x: 0, y: 0 };
    } catch {
      return { x: 0, y: 0 };
    }
  });

  const handleDragStart = () => {
    isDragging.current = true;
  };

  const handleDragEnd = (_: any, info: any) => {
    const newPos = {
      x: position.x + info.offset.x,
      y: position.y + info.offset.y
    };
    setPosition(newPos);
    localStorage.setItem("murshid_menu_pos", JSON.stringify(newPos));

    setTimeout(() => {
      isDragging.current = false;
    }, 150);
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 pointer-events-none" dir={dir}>
      <div className="relative w-full h-24 px-4 md:px-8">
        <AnimatePresence>
          {!isMenuOpen && (
            <motion.button
              initial={{ opacity: 0, scale: 0.5, rotate: -45 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              exit={{ opacity: 0, scale: 0.5, rotate: 45 }}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
              onClick={onMenuToggle}
              className={cn(
                "fixed top-6 z-[100] pointer-events-auto",
                dir === "rtl" ? "right-6" : "left-6",
                "h-14 w-14 rounded-2xl flex items-center justify-center transition-all duration-300",
                "bg-background/60 text-primary border border-primary/20 shadow-[0_0_20px_rgba(0,255,255,0.15)] backdrop-blur-xl"
              )}
              aria-label="Open Menu"
            >
              <Menu className="h-8 w-8" />
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
});

TopHeader.displayName = "TopHeader";

export default TopHeader;
