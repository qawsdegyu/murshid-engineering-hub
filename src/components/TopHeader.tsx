import { memo, useState, useRef } from "react";
import { Menu, X } from "lucide-react";
import { usePreferences } from "@/contexts/PreferencesContext";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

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
    <header className="fixed top-0 left-0 right-0 z-50 pointer-events-none" dir="rtl">
      <div className="relative w-full h-24 px-4 md:px-8">
        <motion.button
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.95 }}
          onClick={onMenuToggle}
          className={cn(
            "fixed top-6 right-6 z-[100] pointer-events-auto",
            "h-14 w-14 rounded-2xl flex items-center justify-center transition-all duration-300",
            "bg-background/60 text-primary border border-primary/20 shadow-[0_0_20px_rgba(0,255,255,0.15)] backdrop-blur-xl",
            isMenuOpen && "bg-background text-secondary border-secondary shadow-[0_0_30px_rgba(255,0,127,0.3)]"
          )}
          aria-label="Toggle Menu"
        >
          <motion.div animate={{ rotate: isMenuOpen ? 90 : 0 }} transition={{ duration: 0.3 }}>
            {isMenuOpen ? <X className="h-8 w-8" /> : <Menu className="h-8 w-8" />}
          </motion.div>
        </motion.button>
      </div>
    </header>
  );
});

TopHeader.displayName = "TopHeader";

export default TopHeader;
