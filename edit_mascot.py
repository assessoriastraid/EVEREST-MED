import re

with open('src/components/StudyDashboard.tsx', 'r') as f:
    content = f.read()

old_get_streak = """  const getStreakStyles = (days: number) => {
    if (days < 10) return { 
      icon: <User className="w-6 h-6 text-neutral-400" />,
      bg: 'bg-zinc-800', 
      glow: '',
      pulse: '',
      title: 'Foco Inicial'
    };
    if (days < 20) return { 
      icon: <User className="w-6 h-6 text-orange-400" />,
      bg: 'bg-orange-500/20', 
      glow: 'shadow-lg shadow-orange-500/20',
      pulse: 'animate-pulse',
      title: 'No Caminho'
    };
    if (days < 30) return { 
      icon: <User className="w-6 h-6 text-red-500" />,
      bg: 'bg-red-500/20', 
      glow: 'shadow-xl shadow-red-500/40',
      pulse: 'animate-pulse',
      title: 'Máquina de Estudo'
    };
    return {
      icon: (
        <div className="relative">
          <Flame className="w-8 h-8 text-white drop-shadow-md" />
          <div className="absolute top-2 right-2 w-1.5 h-1.5 bg-yellow-200 drop-shadow-[0_0_5px_rgba(255,255,255,1)] rounded-full animate-ping" />
        </div>
      ),
      bg: 'bg-gradient-to-tr from-red-600 to-orange-500', 
      glow: 'shadow-2xl shadow-red-600/60',
      pulse: 'animate-bounce',
      title: 'Semideus da Aprovação'
    };
  };"""

new_get_streak = """  const getStreakStyles = (days: number) => {
    if (days < 10) return { 
      icon: <span className="text-2xl">😠</span>,
      bg: 'bg-zinc-800 border border-zinc-700', 
      glow: '',
      pulse: '',
      title: 'Aquecendo o ódio'
    };
    if (days < 20) return { 
      icon: <span className="text-2xl">😡</span>,
      bg: 'bg-orange-900/40 border border-orange-500/50', 
      glow: 'shadow-lg shadow-orange-500/20',
      pulse: 'animate-pulse',
      title: 'Puto & Focado'
    };
    if (days < 30) return { 
      icon: <span className="text-2xl">🤬</span>,
      bg: 'bg-red-900/40 border border-red-500/50', 
      glow: 'shadow-xl shadow-red-500/40',
      pulse: 'animate-pulse',
      title: 'Modo Psicopata'
    };
    return {
      icon: (
        <div className="relative">
          <span className="text-3xl filter drop-shadow-[0_0_8px_rgba(255,0,0,0.8)]">👹</span>
          <div className="absolute top-0 right-0 w-2 h-2 bg-red-500 drop-shadow-[0_0_5px_rgba(255,0,0,1)] rounded-full animate-ping" />
        </div>
      ),
      bg: 'bg-gradient-to-tr from-red-950 to-red-600 border border-red-500', 
      glow: 'shadow-2xl shadow-red-600/80',
      pulse: 'animate-bounce',
      title: 'Semideus da Aprovação (PUTASSO)'
    };
  };"""

content = content.replace(old_get_streak, new_get_streak)

with open('src/components/StudyDashboard.tsx', 'w') as f:
    f.write(content)
