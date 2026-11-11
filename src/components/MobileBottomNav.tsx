import React, { useRef, useEffect, useState } from 'react';
import { 
  Compass, TrendingUp, BookOpen, Zap, Layers, AlertTriangle, 
  PenTool, Trophy, Brain, Gift, Sliders 
} from 'lucide-react';
import { ActiveTab } from '../types';

interface MobileBottomNavProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  onSelectTab,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const activeTabRef = useRef<HTMLButtonElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const navItems: { id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'dashboard', label: 'Início', icon: Compass },
    { id: 'analytics', label: 'Evolução', icon: TrendingUp },
    { id: 'subjects', label: 'Matérias', icon: BookOpen },
    { id: 'method', label: 'Método 1h', icon: Zap },
    { id: 'pillars', label: '10 Pilares', icon: Layers },
    { id: 'errors', label: 'Banco de Erros', icon: AlertTriangle },
    { id: 'essay', label: 'Redação 1000', icon: PenTool },
    { id: 'mock-tests', label: 'Simulados', icon: Trophy },
    { id: 'flashcards', label: 'Flashcards', icon: Brain },
    { id: 'rewards', label: 'Recompensas', icon: Gift },
    { id: 'editor', label: 'Modo Editor', icon: Sliders },
  ];

  const checkScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    setCanScrollLeft(scrollLeft > 6);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 6);
  };

  useEffect(() => {
    checkScroll();
    const el = scrollContainerRef.current;
    if (el) {
      el.addEventListener('scroll', checkScroll, { passive: true });
      window.addEventListener('resize', checkScroll);
    }
    return () => {
      if (el) el.removeEventListener('scroll', checkScroll);
      window.removeEventListener('resize', checkScroll);
    };
  }, []);

  // Center active tab when it changes
  useEffect(() => {
    if (activeTabRef.current) {
      activeTabRef.current.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
  }, [activeTab]);

  return (
    <div className="fixed bottom-3 left-0 right-0 z-40 px-2 sm:px-4 flex justify-center pointer-events-none lg:hidden">
      <div className="pointer-events-auto w-full max-w-lg relative bg-[#0c0c0e]/95 backdrop-blur-2xl border border-zinc-800/90 rounded-full shadow-[0_12px_45px_rgba(0,0,0,0.9)] p-1.5 overflow-hidden flex items-center">
        
        {/* Subtle Edge Gradients signaling overflow to left or right */}
        <div 
          className={`pointer-events-none absolute left-0 top-0 bottom-0 w-8 rounded-l-full bg-gradient-to-r from-[#0c0c0e] via-[#0c0c0e]/80 to-transparent z-10 transition-opacity duration-300 ${
            canScrollLeft ? 'opacity-100' : 'opacity-0'
          }`} 
        />
        <div 
          className={`pointer-events-none absolute right-0 top-0 bottom-0 w-8 rounded-r-full bg-gradient-to-l from-[#0c0c0e] via-[#0c0c0e]/80 to-transparent z-10 transition-opacity duration-300 ${
            canScrollRight ? 'opacity-100' : 'opacity-0'
          }`} 
        />

        {/* Horizontally Swipeable Navigation Bar */}
        <nav
          ref={scrollContainerRef}
          aria-label="Navegação Geral Mobile"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scroll-smooth px-2 py-0.5 w-full touch-pan-x"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;

            return (
              <button
                key={item.id}
                ref={isActive ? activeTabRef : null}
                onClick={() => onSelectTab(item.id)}
                className={`shrink-0 min-h-[42px] px-3.5 py-1.5 rounded-full flex items-center gap-1.5 transition-all duration-200 active:scale-95 whitespace-nowrap select-none ${
                  isActive
                    ? 'bg-red-600 text-white font-bold shadow-[0_3px_14px_rgba(220,38,38,0.5)]'
                    : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/60 font-medium'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'stroke-[2.5]' : 'stroke-[1.8]'}`} />
                <span className="text-xs tracking-tight">
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
};
