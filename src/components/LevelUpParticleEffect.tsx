import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Crown, Sparkles, Flame, ShieldAlert, Award, Zap, Eye, Skull } from 'lucide-react';
import { playLevelUpSound, playImpactMilestoneSound } from '../utils/audioSynth';

interface Particle {
  id: number;
  x: number;
  y: number;
  size: number;
  color: string;
  angle: number;
  speed: number;
}

interface LevelUpParticleEffectProps {
  showParticles: boolean;
  impactMilestone: number | null; // e.g. 10, 20, 30, 40, 50...
  onCloseMilestone?: () => void;
  cardLevel?: number;
}

export function LevelUpParticleEffect({
  showParticles,
  impactMilestone,
  onCloseMilestone,
  cardLevel
}: LevelUpParticleEffectProps) {
  const [particles, setParticles] = useState<Particle[]>([]);

  // Generate particle burst when showParticles becomes true
  useEffect(() => {
    if (showParticles) {
      playLevelUpSound();
      const colors = ['#dc2626', '#ef4444', '#f59e0b', '#fbbf24', '#7c3aed', '#ffffff'];
      const newParticles: Particle[] = Array.from({ length: 32 }, (_, i) => ({
        id: i,
        x: 0,
        y: 0,
        size: Math.random() * 8 + 4,
        color: colors[Math.floor(Math.random() * colors.length)],
        angle: (Math.PI * 2 * i) / 32 + (Math.random() - 0.5) * 0.5,
        speed: Math.random() * 120 + 60
      }));
      setParticles(newParticles);

      const timer = setTimeout(() => {
        setParticles([]);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [showParticles]);

  // Trigger sound effect for milestone
  useEffect(() => {
    if (impactMilestone) {
      playImpactMilestoneSound();
    }
  }, [impactMilestone]);

  return (
    <>
      {/* 1. Burst Particles Overlay */}
      <AnimatePresence>
        {particles.length > 0 && (
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center z-40 overflow-hidden">
            {particles.map((p) => {
              const dx = Math.cos(p.angle) * p.speed;
              const dy = Math.sin(p.angle) * p.speed;
              return (
                <motion.div
                  key={p.id}
                  initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                  animate={{ x: dx, y: dy, opacity: 0, scale: 0.2 }}
                  transition={{ duration: 0.9, ease: 'easeOut' }}
                  className="absolute rounded-full shadow-lg"
                  style={{
                    width: p.size,
                    height: p.size,
                    backgroundColor: p.color,
                    boxShadow: `0 0 10px ${p.color}`
                  }}
                />
              );
            })}
          </div>
        )}
      </AnimatePresence>

      {/* 2. Impact Milestone Modal (Marcos de 10 em 10 Níveis) */}
      <AnimatePresence>
        {impactMilestone !== null && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <motion.div
              initial={{ scale: 0.5, opacity: 0, rotate: -5 }}
              animate={{ scale: 1, opacity: 1, rotate: 0 }}
              exit={{ scale: 0.7, opacity: 0, rotate: 5 }}
              transition={{ type: 'spring', stiffness: 300, damping: 20 }}
              className="relative max-w-md w-full bg-gradient-to-br from-zinc-950 via-[#18080a] to-black border-2 border-red-500 rounded-3xl p-6 sm:p-8 text-center shadow-[0_0_80px_rgba(220,38,38,0.6)] space-y-5 overflow-hidden"
            >
              {/* Animated Screen Shake / Glow Background */}
              <div className="absolute -top-12 -left-12 w-48 h-48 bg-red-600/20 rounded-full blur-3xl animate-pulse pointer-events-none" />
              <div className="absolute -bottom-12 -right-12 w-48 h-48 bg-yellow-500/20 rounded-full blur-3xl animate-pulse pointer-events-none" />

              {/* Icon Badge */}
              <div className="mx-auto w-20 h-20 bg-gradient-to-tr from-red-700 via-red-600 to-amber-500 rounded-2xl border-2 border-yellow-300 shadow-2xl flex items-center justify-center relative">
                <Crown className="w-10 h-10 text-white fill-yellow-200 animate-bounce" />
                <Eye className="w-5 h-5 text-yellow-300 absolute -top-2 -right-2 animate-pulse" />
                <Sparkles className="w-5 h-5 text-yellow-200 absolute -bottom-2 -left-2 animate-ping" />
              </div>

              <div>
                <span className="px-3 py-1 rounded-full bg-red-600/20 border border-red-500/40 text-red-400 font-black text-[10px] tracking-widest uppercase">
                  MARCO SHARINGAN ALCANÇADO ⚡
                </span>
                <h2 className="text-2xl sm:text-3xl font-black text-white mt-2 tracking-tight">
                  IMPACTO NÍVEL {impactMilestone}!
                </h2>
                <p className="text-xs sm:text-sm text-neutral-300 mt-2 leading-relaxed">
                  Você superou as barreiras comuns e elevou este conhecimento ao <strong className="text-red-400">Nível {impactMilestone}</strong> do Clã Uchiha!
                </p>
              </div>

              {/* Milestone Details Badge */}
              <div className="p-4 bg-zinc-900/90 border border-red-900/50 rounded-2xl flex items-center justify-around gap-2 text-xs font-bold text-neutral-200">
                <div className="flex flex-col items-center">
                  <Flame className="w-5 h-5 text-red-500 mb-1" />
                  <span>Domínio Total</span>
                </div>
                <div className="w-px h-8 bg-zinc-800" />
                <div className="flex flex-col items-center">
                  <Zap className="w-5 h-5 text-yellow-400 mb-1" />
                  <span>Chama de 10 em 10</span>
                </div>
                <div className="w-px h-8 bg-zinc-800" />
                <div className="flex flex-col items-center">
                  <Award className="w-5 h-5 text-amber-400 mb-1" />
                  <span>Sombra Suprema</span>
                </div>
              </div>

              {/* Close Button */}
              <button
                onClick={onCloseMilestone}
                className="w-full py-3.5 bg-gradient-to-r from-red-600 to-red-800 hover:from-red-500 hover:to-red-700 text-white font-extrabold rounded-xl shadow-lg shadow-red-600/30 transition transform active:scale-95 text-sm uppercase tracking-wider"
              >
                Continuar a Jornada Uchiha 👁️
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
