import React, { useRef, useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { 
  Compass, TrendingUp, BookOpen, Trophy, Zap, Layers, AlertTriangle, 
  PenTool, Brain, Gift, Sliders, CloudLightning, Database, Skull,
  ChevronLeft, ChevronRight, Mountain 
} from 'lucide-react';
import { ActiveTab } from '../types';

interface NavigationProps {
  activeTab: ActiveTab;
  setActiveTab: (tab: ActiveTab) => void;
  onSaveData: () => void;
  isSaving: boolean;
  lastSavedAt?: string;
}

export const Navigation: React.FC<NavigationProps> = ({
  activeTab,
  setActiveTab,
  onSaveData,
  isSaving,
}) => {
  const navContainerRef = useRef<HTMLDivElement>(null);
  const activeBtnRef = useRef<HTMLButtonElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const tabsList: { id: ActiveTab; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Início', icon: <Compass className="w-3.5 h-3.5" /> },
    { id: 'analytics', label: 'Evolução', icon: <TrendingUp className="w-3.5 h-3.5" /> },
    { id: 'subjects', label: 'Matérias', icon: <BookOpen className="w-3.5 h-3.5" /> },
    { id: 'method', label: 'Método 1h', icon: <Zap className="w-3.5 h-3.5" /> },
    { id: 'pillars', label: '10 Pilares', icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'errors', label: 'Banco de Erros', icon: <AlertTriangle className="w-3.5 h-3.5" /> },
    { id: 'essay', label: 'Redação 1000', icon: <PenTool className="w-3.5 h-3.5" /> },
    { id: 'mock-tests', label: 'Simulados', icon: <Trophy className="w-3.5 h-3.5" /> },
    { id: 'flashcards', label: 'Flashcards', icon: <Brain className="w-3.5 h-3.5" /> },
    { id: 'rewards', label: 'Recompensas', icon: <Gift className="w-3.5 h-3.5" /> },
    { id: 'editor', label: 'Modo Editor', icon: <Sliders className="w-3.5 h-3.5" /> },
  ];

  const updateScrollBounds = useCallback(() => {
    const el = navContainerRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    setCanScrollLeft(scrollLeft > 4);
    setCanScrollRight(scrollLeft < scrollWidth - clientWidth - 4);
  }, []);

  useEffect(() => {
    updateScrollBounds();
    const el = navContainerRef.current;
    if (el) {
      el.addEventListener('scroll', updateScrollBounds, { passive: true });
      window.addEventListener('resize', updateScrollBounds);
    }
    return () => {
      if (el) el.removeEventListener('scroll', updateScrollBounds);
      window.removeEventListener('resize', updateScrollBounds);
    };
  }, [updateScrollBounds]);

  // Center active tab smoothly on change
  useEffect(() => {
    if (activeBtnRef.current) {
      activeBtnRef.current.scrollIntoView({
        behavior: 'smooth',
        inline: 'center',
        block: 'nearest',
      });
    }
    updateScrollBounds();
  }, [activeTab, updateScrollBounds]);

  const handleScrollLeft = () => {
    navContainerRef.current?.scrollBy({ left: -220, behavior: 'smooth' });
  };

  const handleScrollRight = () => {
    navContainerRef.current?.scrollBy({ left: 220, behavior: 'smooth' });
  };

  const handleWheel = (e: React.WheelEvent) => {
    if (navContainerRef.current && Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      navContainerRef.current.scrollLeft += e.deltaY;
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-[#09090b]/95 backdrop-blur-xl border-b border-zinc-800/80 px-3 md:px-6 py-2 transition-all">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        
        {/* Brand Logo & Subtitle */}
        <div 
          className="flex items-center gap-2.5 shrink-0 cursor-pointer select-none" 
          onClick={() => setActiveTab('dashboard')}
        >
          <motion.div 
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            className="w-8 h-8 bg-zinc-950 border border-red-600/60 rounded-xl flex items-center justify-center p-1 shadow-[0_0_10px_rgba(220,38,38,0.3)]"
            title="EVEREST MED"
          >
            <Mountain className="w-5 h-5 text-red-200" />
          </motion.div>

          <div className="flex flex-col">
            <div className="flex items-center gap-1.5">
              <span className="text-sm sm:text-base font-black text-white tracking-tight leading-none">
                EVEREST
              </span>
              <span className="text-red-500 font-black text-[9px] bg-red-600/15 border border-red-500/30 px-1.5 py-0.5 rounded tracking-wider leading-none">
                MED
              </span>
            </div>
            <span className="text-[8px] sm:text-[9px] font-bold text-zinc-400 tracking-wider uppercase mt-0.5">
              ESTUDOS DE ALTA PERFORMANCE
            </span>
          </div>
        </div>

        {/* Desktop Navigation with Smooth Scroll Arrows */}
        <div className="hidden lg:flex items-center relative flex-1 max-w-3xl mx-2">
          {/* Scroll Left Arrow */}
          <button
            onClick={handleScrollLeft}
            disabled={!canScrollLeft}
            aria-label="Rolar abas para a esquerda"
            className={`w-7 h-7 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-300 transition-all mr-1 shrink-0 ${
              canScrollLeft
                ? 'opacity-100 hover:text-white hover:bg-zinc-800 hover:border-zinc-700 cursor-pointer shadow-sm'
                : 'opacity-0 pointer-events-none'
            }`}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          {/* Navigation Bar Container */}
          <nav
            ref={navContainerRef}
            onWheel={handleWheel}
            aria-label="Navegação Principal Desktop"
            className="flex items-center gap-1 bg-zinc-950/90 p-1 rounded-xl border border-zinc-800/80 overflow-x-auto no-scrollbar scroll-smooth flex-1"
          >
            {tabsList.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  ref={isActive ? activeBtnRef : null}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold tracking-tight transition-all whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-red-600 text-white shadow-sm shadow-red-600/30'
                      : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900/70 font-medium'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Scroll Right Arrow */}
          <button
            onClick={handleScrollRight}
            disabled={!canScrollRight}
            aria-label="Rolar abas para a direita"
            className={`w-7 h-7 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-zinc-300 transition-all ml-1 shrink-0 ${
              canScrollRight
                ? 'opacity-100 hover:text-white hover:bg-zinc-800 hover:border-zinc-700 cursor-pointer shadow-sm'
                : 'opacity-0 pointer-events-none'
            }`}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Header Right spacer (sync removed as requested) */}
        <div className="shrink-0"></div>
      </div>
    </header>
  );
};
