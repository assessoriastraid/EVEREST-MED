import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Layers, 
  BookOpen, 
  Brain, 
  Compass, 
  FlaskConical, 
  PenTool,
  ChevronDown,
  Zap,
  CheckCircle2,
  Check,
  Dna,
  Sparkles,
  Search,
  Eye,
  Award,
  BarChart3,
  TrendingUp,
  PieChart,
  Activity
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  CartesianGrid, 
  Cell 
} from 'recharts';
import { StudyTopic, FiveStepSession, StudyArea } from '../types';
import { SubjectInfo, SubjectLevelInfo } from '../data/subjectPillarsData';
import { useSubjectPillars } from '../hooks/useSubjectPillars';
import { Plus, Edit2, X, Trash2 } from 'lucide-react';

interface PillarsViewProps {
  topics: StudyTopic[];
  fiveStepSessions: FiveStepSession[];
  onNavigateToMethod: (topicId: string) => void;
  onStartMethodForSublevel: (sublevelName: string, subjectName: string, level: number) => void;
}

export const PillarsView: React.FC<PillarsViewProps> = ({ 
  topics, 
  fiveStepSessions, 
  onNavigateToMethod,
  onStartMethodForSublevel
}) => {
  const { pillarsData, savePillars } = useSubjectPillars();
  const SUBJECTS_PILLARS_DATA = pillarsData;
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('biologia');
  
  // EDIT STATE
  const [isEditingSubject, setIsEditingSubject] = useState(false);
  const [editingLevels, setEditingLevels] = useState<SubjectLevelInfo[]>([]);
  const [editingTitle, setEditingTitle] = useState('');
  const [editingArea, setEditingArea] = useState<StudyArea>('Ciências da Natureza');
  const [editingIconName, setEditingIconName] = useState<string>('BookOpen');

  // Timer Configuration State for 5 Step Method within Pillars
  const [showPillarsTimerModal, setShowPillarsTimerModal] = useState(false);
  const [stepDurations, setStepDurations] = useState<Record<number, number>>(() => {
    try {
      const saved = localStorage.getItem('everest_5step_durations_v1');
      return saved ? JSON.parse(saved) : { 1: 720, 2: 360, 3: 600, 4: 600, 5: 1200 };
    } catch (e) {
      return { 1: 720, 2: 360, 3: 600, 4: 600, 5: 1200 };
    }
  });

  const saveTimerDurations = (newDurations: Record<number, number>) => {
    setStepDurations(newDurations);
    try {
      localStorage.setItem('everest_5step_durations_v1', JSON.stringify(newDurations));
    } catch (e) {
      console.error(e);
    }
  };

  // Quick edit helper for sublevel item
  const handleQuickEditSublevel = (levelNum: number, subIndex: number) => {
    const levelObj = currentSubject.levels.find(l => l.level === levelNum);
    if (!levelObj) return;
    const currentText = levelObj.sublevels[subIndex];
    const newText = prompt('Editar nome da submatéria / conteúdo:', currentText);
    if (newText !== null && newText.trim() !== '') {
      const updatedLevels = currentSubject.levels.map(l => {
        if (l.level === levelNum) {
          const newSubs = [...l.sublevels];
          newSubs[subIndex] = newText.trim();
          return { ...l, sublevels: newSubs };
        }
        return l;
      });
      const updatedData = SUBJECTS_PILLARS_DATA.map(s => 
        s.id === selectedSubjectId ? { ...s, levels: updatedLevels } : s
      );
      savePillars(updatedData);
    }
  };

  const handleQuickDeleteSublevel = (levelNum: number, subIndex: number) => {
    if (!confirm('Deseja excluir esta submatéria?')) return;
    const updatedLevels = currentSubject.levels.map(l => {
      if (l.level === levelNum) {
        const newSubs = l.sublevels.filter((_, idx) => idx !== subIndex);
        return { ...l, sublevels: newSubs };
      }
      return l;
    });
    const updatedData = SUBJECTS_PILLARS_DATA.map(s => 
      s.id === selectedSubjectId ? { ...s, levels: updatedLevels } : s
    );
    savePillars(updatedData);
  };

  const handleQuickAddSublevel = (levelNum: number) => {
    const newText = prompt('Nome do novo conteúdo / submatéria:');
    if (newText !== null && newText.trim() !== '') {
      const updatedLevels = currentSubject.levels.map(l => {
        if (l.level === levelNum) {
          return { ...l, sublevels: [...l.sublevels, newText.trim()] };
        }
        return l;
      });
      const updatedData = SUBJECTS_PILLARS_DATA.map(s => 
        s.id === selectedSubjectId ? { ...s, levels: updatedLevels } : s
      );
      savePillars(updatedData);
    }
  };
  
  const handleStartEdit = () => {
    setEditingTitle(currentSubject.name);
    setEditingArea(currentSubject.area || 'Ciências da Natureza');
    setEditingIconName(currentSubject.iconName || 'BookOpen');
    setEditingLevels(JSON.parse(JSON.stringify(currentSubject.levels)));
    setIsEditingSubject(true);
  };
  
  const handleSaveEdit = () => {
    const cleanedLevels = editingLevels.map(lvl => ({
      ...lvl,
      title: lvl.title.trim() || `Pilar ${lvl.level}`,
      desc: lvl.desc.trim() || 'Descrição do pilar',
      sublevels: lvl.sublevels
        .map(s => s.trim())
        .filter(Boolean)
    }));

    const newData = SUBJECTS_PILLARS_DATA.map(s => {
      if (s.id === selectedSubjectId) {
        return { 
          ...s, 
          name: editingTitle.trim() || 'Nova Matéria',
          area: editingArea,
          iconName: editingIconName,
          levels: cleanedLevels 
        };
      }
      return s;
    });
    savePillars(newData);
    setIsEditingSubject(false);
  };
  
  const handleAddSubject = () => {
    const newId = 'materia_' + Date.now();
    const novaMateria: SubjectInfo = {
      id: newId,
      name: 'Nova Matéria',
      area: 'Ciências da Natureza' as StudyArea,
      iconName: 'BookOpen',
      levels: [
        { level: 1, title: 'Pilar 1: Básico', desc: 'Conceitos Iniciais', sublevels: ['Conteúdo 1', 'Conteúdo 2'] }
      ]
    };
    savePillars([...SUBJECTS_PILLARS_DATA, novaMateria]);
    setSelectedSubjectId(newId);
    setEditingTitle(novaMateria.name);
    setEditingArea(novaMateria.area);
    setEditingIconName(novaMateria.iconName);
    setEditingLevels(novaMateria.levels);
    setIsEditingSubject(true);
  };
  
  const handleDeleteSubject = () => {
    if (confirm('Tem certeza que deseja apagar esta matéria?')) {
      const newData = SUBJECTS_PILLARS_DATA.filter(s => s.id !== selectedSubjectId);
      if (newData.length > 0) {
        savePillars(newData);
        setSelectedSubjectId(newData[0].id);
        setIsEditingSubject(false);
      } else {
        alert("Você precisa ter pelo menos uma matéria.");
      }
    }
  };

  const [expandedPillar, setExpandedPillar] = useState<number | null>(1);
  const [searchSublevel, setSearchSublevel] = useState<string>('');
  const [chartTab, setChartTab] = useState<'current_subject' | 'all_subjects' | 'global_levels'>('current_subject');

  // Persistent state for "Visto" (Seen) contents
  const [seenSublevels, setSeenSublevels] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem('everest_seen_sublevels');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  });

  const toggleSeen = (key: string) => {
    setSeenSublevels(prev => {
      const updated = { ...prev, [key]: !prev[key] };
      try {
        localStorage.setItem('everest_seen_sublevels', JSON.stringify(updated));
      } catch (e) {
        console.error(e);
      }
      return updated;
    });
  };

  const currentSubject: SubjectInfo = SUBJECTS_PILLARS_DATA.find(s => s.id === selectedSubjectId) || SUBJECTS_PILLARS_DATA[0];

  const getSubjectIcon = (iconName: string) => {
    switch (iconName) {
      case 'Dna': return <Dna className="w-4 h-4" />;
      case 'FlaskConical': return <FlaskConical className="w-4 h-4" />;
      case 'Zap': return <Zap className="w-4 h-4" />;
      case 'Compass': return <Compass className="w-4 h-4" />;
      case 'BookOpen': return <BookOpen className="w-4 h-4" />;
      case 'Brain': return <Brain className="w-4 h-4" />;
      case 'PenTool': return <PenTool className="w-4 h-4" />;
      default: return <Layers className="w-4 h-4" />;
    }
  };

  // Calculate subject overall progress
  const allSublevels = currentSubject.levels.flatMap(l => 
    l.sublevels.map(sub => `${currentSubject.id}::${l.level}::${sub}`)
  );
  const totalSublevels = allSublevels.length;
  const totalSeen = allSublevels.filter(key => seenSublevels[key]).length;
  const overallPercentage = totalSublevels > 0 ? Math.round((totalSeen / totalSublevels) * 100) : 0;

  // Chart Data calculations
  // 1. Current subject levels data (Nível 1 to 11)
  const currentSubjectLevelData = currentSubject.levels.map(lvl => {
    const total = lvl.sublevels.length;
    const seen = lvl.sublevels.filter(sub => seenSublevels[`${currentSubject.id}::${lvl.level}::${sub}`]).length;
    const pct = total > 0 ? Math.round((seen / total) * 100) : 0;
    return {
      level: `Nív ${lvl.level}`,
      levelNum: lvl.level,
      fullTitle: `Nível ${lvl.level}: ${lvl.title}`,
      porcentagem: pct,
      vistos: seen,
      total: total,
    };
  });

  // 2. All 10 subjects data ("Um Todo")
  const allSubjectsData = SUBJECTS_PILLARS_DATA.map(subj => {
    const subjSublevels = subj.levels.flatMap(l => 
      l.sublevels.map(sub => `${subj.id}::${l.level}::${sub}`)
    );
    const total = subjSublevels.length;
    const seen = subjSublevels.filter(key => seenSublevels[key]).length;
    const pct = total > 0 ? Math.round((seen / total) * 100) : 0;

    return {
      name: subj.name,
      id: subj.id,
      porcentagem: pct,
      vistos: seen,
      total: total,
    };
  });

  // 3. Global levels data across all subjects
  const globalLevelData = Array.from({ length: 11 }, (_, i) => {
    const levelNum = i + 1;
    let levelTotal = 0;
    let levelSeen = 0;

    SUBJECTS_PILLARS_DATA.forEach(subj => {
      const lvl = subj.levels.find(l => l.level === levelNum);
      if (lvl) {
        lvl.sublevels.forEach(sub => {
          levelTotal++;
          if (seenSublevels[`${subj.id}::${lvl.level}::${sub}`]) {
            levelSeen++;
          }
        });
      }
    });

    const pct = levelTotal > 0 ? Math.round((levelSeen / levelTotal) * 100) : 0;

    return {
      level: `Nível ${levelNum}`,
      levelNum,
      fullTitle: `Nível ${levelNum} (Global)`,
      porcentagem: pct,
      vistos: levelSeen,
      total: levelTotal
    };
  });

  // Global Grand Totals
  const grandTotalSublevels = SUBJECTS_PILLARS_DATA.reduce((acc, subj) => {
    return acc + subj.levels.reduce((lAcc, l) => lAcc + l.sublevels.length, 0);
  }, 0);
  const grandTotalSeen = Object.values(seenSublevels).filter(Boolean).length;
  const grandPercentage = grandTotalSublevels > 0 ? Math.round((grandTotalSeen / grandTotalSublevels) * 100) : 0;

  // Custom Recharts Tooltip
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-panel border border-zinc-700 p-3 rounded-xl shadow-sm text-xs space-y-1">
          <p className="font-semibold text-white">{data.fullTitle || data.name || label}</p>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            <p className="text-emerald-400 font-bold">{data.porcentagem}% Visto</p>
          </div>
          <p className="text-neutral-400">{data.vistos} de {data.total} conteúdos marcados como vistos</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-8 bg-[#09090b]">
      {/* Header Banner */}
      <div className="screen-intro p-6 md:p-8 bg-gradient-to-r from-zinc-900 via-zinc-950 to-zinc-900 border border-zinc-800 rounded-2xl shadow-sm relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-red-600/20 text-red-400 border border-red-500/30 text-[10px] font-semibold uppercase tracking-widest flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-red-500" /> Matriz do ENEM MED
            </span>
            <span className="text-xs text-neutral-400 font-bold">11 Níveis e Conteúdos Individuais</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
            Trilha de domínio
          </h1>
          <p className="text-xs md:text-sm text-neutral-400 leading-relaxed">
            Cada matéria tem 11 níveis. Você pode acompanhar os <strong className="text-red-400">gráficos de evolução por nível e no todo</strong>, marque o que já viu e treine no <strong className="text-red-400">Método 5 Etapas</strong>.
          </p>
        </div>

        {/* Overall Progress Badge */}
        <div className="bg-panel/90 border border-zinc-800 rounded-2xl p-4 shrink-0 min-w-[200px] flex flex-col items-center justify-center text-center">
          <div className="text-[10px] uppercase font-semibold text-neutral-400 tracking-wider mb-1 flex items-center gap-1">
            <Award className="w-3.5 h-3.5 text-emerald-400" /> Progresso {currentSubject.name}
          </div>
          <div className="text-2xl font-bold text-white flex items-baseline gap-1">
            <span>{totalSeen}</span>
            <span className="text-xs font-normal text-neutral-500">/ {totalSublevels} vistos</span>
          </div>
          <div className="w-full bg-zinc-800 h-2 rounded-full mt-2 overflow-hidden">
            <div 
              className="bg-emerald-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${overallPercentage}%` }}
            />
          </div>
          <span className="text-[10px] font-bold text-emerald-400 mt-1">{overallPercentage}% Concluído</span>
        </div>
      </div>

      {/* EVOLUTION CHARTS SECTION (Gráficos de Evolução por Nível e Um Todo) */}
      <details className="analysis-disclosure"><summary><span>ANÁLISE DE DESEMPENHO</span>Gráficos de evolução por matéria e nível<ChevronDown className="w-4 h-4" /></summary>
      <div className="bg-canvas border border-zinc-800 rounded-2xl p-6 md:p-8 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-800/80 pb-5">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-emerald-400" />
              <h2 className="text-xl font-bold text-white">Gráficos de Evolução de Aprendizado</h2>
            </div>
            <p className="text-xs text-neutral-400">
              Análise visual do seu progresso por Nível (1 a 11) e no Todo (todas as 10 disciplinas).
            </p>
          </div>

          {/* Chart View Selector Tabs */}
          <div className="flex items-center gap-1 bg-panel/90 border border-zinc-800 p-1 rounded-2xl overflow-x-auto no-scrollbar max-w-full text-xs font-bold self-start md:self-auto">
            <button
              onClick={() => setChartTab('current_subject')}
              className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap active:scale-95 ${
                chartTab === 'current_subject'
                  ? 'bg-red-600 text-white shadow-md'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <BarChart3 className="w-3.5 h-3.5" /> Níveis de {currentSubject.name}
            </button>
            <button
              onClick={() => setChartTab('all_subjects')}
              className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap active:scale-95 ${
                chartTab === 'all_subjects'
                  ? 'bg-red-600 text-white shadow-md'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <PieChart className="w-3.5 h-3.5" /> Visão Geral ("Um Todo")
            </button>
            <button
              onClick={() => setChartTab('global_levels')}
              className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 whitespace-nowrap active:scale-95 ${
                chartTab === 'global_levels'
                  ? 'bg-red-600 text-white shadow-md'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Activity className="w-3.5 h-3.5" /> Níveis Globais (1 a 11)
            </button>
          </div>
        </div>

        {/* Global Summary Metrics Strip */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="bg-panel/60 border border-zinc-800/80 rounded-2xl p-4">
            <span className="text-[10px] font-semibold uppercase text-neutral-400 tracking-wider block">
              Total Geral Visto ("Um Todo")
            </span>
            <div className="text-2xl font-bold text-white mt-1">
              {grandTotalSeen} <span className="text-xs text-neutral-500 font-normal">/ {grandTotalSublevels}</span>
            </div>
            <div className="text-[10px] font-bold text-emerald-400 mt-1">
              {grandPercentage}% de todo o edital ENEM
            </div>
          </div>

          <div className="bg-panel/60 border border-zinc-800/80 rounded-2xl p-4">
            <span className="text-[10px] font-semibold uppercase text-neutral-400 tracking-wider block">
              Evolução em {currentSubject.name}
            </span>
            <div className="text-2xl font-bold text-white mt-1">
              {totalSeen} <span className="text-xs text-neutral-500 font-normal">/ {totalSublevels}</span>
            </div>
            <div className="text-[10px] font-bold text-red-400 mt-1">
              {overallPercentage}% desta matéria
            </div>
          </div>

          <div className="bg-panel/60 border border-zinc-800/80 rounded-2xl p-4">
            <span className="text-[10px] font-semibold uppercase text-neutral-400 tracking-wider block">
              Níveis 100% Vistos ({currentSubject.name})
            </span>
            <div className="text-2xl font-bold text-emerald-400 mt-1">
              {currentSubjectLevelData.filter(d => d.porcentagem === 100).length} <span className="text-xs text-neutral-500 font-normal">/ 11 Níveis</span>
            </div>
            <div className="text-[10px] font-bold text-neutral-400 mt-1">
              Níveis Masterizados
            </div>
          </div>

          <div className="bg-panel/60 border border-zinc-800/80 rounded-2xl p-4">
            <span className="text-[10px] font-semibold uppercase text-neutral-400 tracking-wider block">
              Matérias Ativas
            </span>
            <div className="text-2xl font-bold text-white mt-1">
              10 <span className="text-xs text-neutral-500 font-normal">Disciplinas</span>
            </div>
            <div className="text-[10px] font-bold text-neutral-400 mt-1">
              Cobertura 100% TRI
            </div>
          </div>
        </div>

        {/* Dynamic Chart Display based on Tab */}
        <div className="bg-panel/30 border border-zinc-800/60 rounded-2xl p-5 pt-6">
          {chartTab === 'current_subject' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-red-500" />
                  Evolução por Nível (Nível 1 ao 11) em {currentSubject.name}
                </h3>
                <span className="text-xs text-neutral-400 font-bold">
                  Clique na barra do Nível para abrir
                </span>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart 
                    data={currentSubjectLevelData}
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                    <XAxis 
                      dataKey="level" 
                      stroke="#71717a" 
                      tick={{ fill: '#a1a1aa', fontSize: 11, fontWeight: 700 }}
                    />
                    <YAxis 
                      stroke="#71717a" 
                      domain={[0, 100]} 
                      tick={{ fill: '#a1a1aa', fontSize: 11 }}
                      unit="%"
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar 
                      dataKey="porcentagem" 
                      radius={[8, 8, 0, 0]}
                      onClick={(data: any) => {
                        if (data && data.levelNum) {
                          setExpandedPillar(data.levelNum);
                        }
                      }}
                      className="cursor-pointer"
                    >
                      {currentSubjectLevelData.map((entry, index) => (
                        <Cell 
                          key={`cell-${index}`} 
                          fill={
                            entry.porcentagem === 100 
                              ? '#10b981' 
                              : entry.porcentagem > 0 
                                ? '#ef4444' 
                                : '#27272a'
                          } 
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {chartTab === 'all_subjects' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <PieChart className="w-4 h-4 text-emerald-400" />
                  Evolução Geral do Edital ("Um Todo" - 10 Disciplinas)
                </h3>
                <span className="text-xs text-neutral-400 font-bold">
                  Total de Conteúdos Vistos em Cada Matéria
                </span>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart 
                    data={allSubjectsData}
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                    <XAxis 
                      dataKey="name" 
                      stroke="#71717a" 
                      tick={{ fill: '#a1a1aa', fontSize: 10, fontWeight: 700 }}
                    />
                    <YAxis 
                      stroke="#71717a" 
                      domain={[0, 100]} 
                      tick={{ fill: '#a1a1aa', fontSize: 11 }}
                      unit="%"
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar 
                      dataKey="porcentagem" 
                      radius={[8, 8, 0, 0]}
                      onClick={(data) => {
                        if (data && data.id) {
                          setSelectedSubjectId(data.id);
                          setChartTab('current_subject');
                        }
                      }}
                      className="cursor-pointer"
                    >
                      {allSubjectsData.map((entry, index) => (
                        <Cell 
                          key={`cell-subj-${index}`} 
                          fill={entry.id === selectedSubjectId ? '#ef4444' : entry.porcentagem > 0 ? '#10b981' : '#3f3f46'} 
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {chartTab === 'global_levels' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                  <Activity className="w-4 h-4 text-blue-400" />
                  Progresso Médio Global por Nível (Nível 1 ao 11 em todas as Matérias)
                </h3>
                <span className="text-xs text-neutral-400 font-bold">
                  Média do Todo
                </span>
              </div>

              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart 
                    data={globalLevelData}
                    margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                    <XAxis 
                      dataKey="level" 
                      stroke="#71717a" 
                      tick={{ fill: '#a1a1aa', fontSize: 11, fontWeight: 700 }}
                    />
                    <YAxis 
                      stroke="#71717a" 
                      domain={[0, 100]} 
                      tick={{ fill: '#a1a1aa', fontSize: 11 }}
                      unit="%"
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Bar dataKey="porcentagem" radius={[8, 8, 0, 0]}>
                      {globalLevelData.map((entry, index) => (
                        <Cell 
                          key={`cell-global-${index}`} 
                          fill={entry.porcentagem === 100 ? '#10b981' : entry.porcentagem > 0 ? '#3b82f6' : '#27272a'} 
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      </div>

      </details>

      {/* Subject Selector Tabs */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-neutral-400">Selecione a Matéria para Detalhar os 11 Níveis:</span>
          <div className="relative w-full max-w-xs">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500" />
            <input 
              type="text" 
              placeholder="Buscar conteúdo ou conceito..."
              value={searchSublevel}
              onChange={(e) => setSearchSublevel(e.target.value)}
              className="w-full pl-8 pr-3 py-1.5 bg-panel border border-zinc-800 rounded-xl text-xs text-white focus:outline-none focus:border-red-500/50"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between w-full">
          <div className="flex flex-wrap items-center gap-2 flex-1">
          {SUBJECTS_PILLARS_DATA.map((subject) => {
            const isSelected = selectedSubjectId === subject.id;
            return (
              <button
                key={subject.id}
                onClick={() => {
                  setSelectedSubjectId(subject.id);
                  setExpandedPillar(1);
                }}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 ${
                  isSelected
                    ? 'bg-red-600 text-white shadow-lg shadow-red-600/20'
                    : 'bg-canvas border border-zinc-800 text-neutral-400 hover:text-white hover:border-zinc-700'
                }`}
              >
                {getSubjectIcon(subject.iconName)} {subject.name}
              </button>
            );
          })}
          </div>
          <div className="flex items-center gap-2 mt-4 sm:mt-0 flex-wrap">
            <button
              onClick={() => setShowPillarsTimerModal(true)}
              className="px-3 py-1.5 bg-panel border border-zinc-700 hover:bg-zinc-800 text-amber-400 font-bold text-xs rounded-lg flex items-center gap-1 transition"
              title="Editar tempo de duração de cada etapa do método"
            >
              <Zap className="w-3 h-3 text-amber-400" /> Editar Timers Método 5 Etapas
            </button>
            <button
              onClick={handleAddSubject}
              className="px-3 py-1.5 bg-panel border border-zinc-700 hover:bg-zinc-800 text-white font-bold text-xs rounded-lg flex items-center gap-1 transition"
            >
              <Plus className="w-3 h-3" /> Adicionar Matéria
            </button>
            {!isEditingSubject ? (
              <button
                onClick={handleStartEdit}
                className="px-3 py-1.5 bg-red-600 border border-red-500 hover:bg-red-700 text-white font-bold text-xs rounded-lg flex items-center gap-1 transition shadow-lg shadow-red-500/20"
              >
                <Edit2 className="w-3 h-3" /> Editar Pilares
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  onClick={() => setIsEditingSubject(false)}
                  className="px-3 py-1.5 bg-zinc-800 border border-zinc-700 text-neutral-300 font-bold text-xs rounded-lg flex items-center gap-1 transition hover:bg-zinc-700"
                >
                  <X className="w-3 h-3" /> Cancelar
                </button>
                <button
                  onClick={handleSaveEdit}
                  className="px-3 py-1.5 bg-emerald-600 border border-emerald-500 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg flex items-center gap-1 transition shadow-lg shadow-emerald-500/20"
                >
                  <Check className="w-3 h-3" /> Salvar Alterações
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {isEditingSubject ? (
        <div className="bg-panel border border-red-500/30 rounded-2xl p-6 md:p-8 shadow-sm animate-in fade-in slide-in-from-top-4">
          <div className="flex items-center justify-between border-b border-zinc-800 pb-4 mb-4">
            <h3 className="text-xl font-bold text-white flex items-center gap-2">
              <Edit2 className="w-5 h-5 text-red-500" /> Modo de Edição: {currentSubject.name}
            </h3>
            <button
              onClick={handleDeleteSubject}
              className="text-xs font-bold text-red-400 bg-red-900/30 hover:bg-red-900/50 px-3 py-1.5 rounded-lg transition flex items-center gap-1 border border-red-500/20"
            >
              <Trash2 className="w-3.5 h-3.5" /> Excluir Matéria
            </button>
          </div>
          
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest block mb-1">Nome da Matéria:</label>
                <input
                  type="text"
                  value={editingTitle}
                  onChange={(e) => setEditingTitle(e.target.value)}
                  placeholder="Ex: Biologia, Física, Redação..."
                  className="w-full bg-canvas border border-zinc-800 rounded-xl px-4 py-2.5 text-xs text-white focus:border-red-500 focus:outline-none font-bold"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest block mb-1">Área do ENEM:</label>
                <select
                  value={editingArea}
                  onChange={(e) => setEditingArea(e.target.value as StudyArea)}
                  className="w-full bg-canvas border border-zinc-800 rounded-xl px-4 py-2.5 text-xs text-white focus:border-red-500 focus:outline-none font-bold"
                >
                  <option value="Ciências da Natureza">Ciências da Natureza</option>
                  <option value="Matemática">Matemática</option>
                  <option value="Ciências Humanas">Ciências Humanas</option>
                  <option value="Linguagens">Linguagens</option>
                  <option value="Inglês">Inglês</option>
                  <option value="Redação">Redação</option>
                  <option value="Macetes & Estratégia">Macetes & Estratégia</option>
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest block mb-1">Ícone:</label>
                <select
                  value={editingIconName}
                  onChange={(e) => setEditingIconName(e.target.value)}
                  className="w-full bg-canvas border border-zinc-800 rounded-xl px-4 py-2.5 text-xs text-white focus:border-red-500 focus:outline-none font-bold"
                >
                  <option value="BookOpen">📖 Livro (BookOpen)</option>
                  <option value="Dna">🧬 DNA / Bio</option>
                  <option value="FlaskConical">🧪 Química / Tubo (FlaskConical)</option>
                  <option value="Zap">⚡ Física / Energia (Zap)</option>
                  <option value="Compass">🧭 Geografia / História (Compass)</option>
                  <option value="Brain">🧠 Mente / Filosofia (Brain)</option>
                  <option value="PenTool">✒️ Redação / Texto (PenTool)</option>
                  <option value="Layers">📚 Camadas / Geral (Layers)</option>
                </select>
              </div>
            </div>
            
            <div className="space-y-6 pt-4">
              <h4 className="text-sm font-bold text-white border-b border-zinc-800 pb-2">Pilares / Níveis (Importância de cair na prova é baseada no nível: 1-3 Muito Alta, 4-6 Alta, 7-9 Média, 10+ Baixa)</h4>
              {editingLevels.map((lvl, index) => (
                <div key={index} className="p-4 bg-canvas border border-zinc-800 rounded-xl space-y-3 relative group">
                  <button 
                    onClick={() => setEditingLevels(editingLevels.filter((_, i) => i !== index))}
                    className="absolute top-4 right-4 text-neutral-500 hover:text-red-400 transition"
                    title="Remover Pilar"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pr-8">
                    <div>
                      <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest block mb-1">Nível / Ordem (Define Peso/Importância):</label>
                      <input
                        type="number"
                        min="1"
                        value={lvl.level}
                        onChange={(e) => {
                          const newLevels = [...editingLevels];
                          newLevels[index].level = Number(e.target.value);
                          setEditingLevels(newLevels);
                        }}
                        className="w-full bg-panel border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-white focus:border-red-500 focus:outline-none font-bold"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest block mb-1">Título do Pilar:</label>
                      <input
                        type="text"
                        value={lvl.title}
                        onChange={(e) => {
                          const newLevels = [...editingLevels];
                          newLevels[index].title = e.target.value;
                          setEditingLevels(newLevels);
                        }}
                        className="w-full bg-panel border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-white focus:border-red-500 focus:outline-none font-bold"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest block mb-1">Descrição Breve:</label>
                      <input
                        type="text"
                        value={lvl.desc}
                        onChange={(e) => {
                          const newLevels = [...editingLevels];
                          newLevels[index].desc = e.target.value;
                          setEditingLevels(newLevels);
                        }}
                        className="w-full bg-panel border border-zinc-800 rounded-lg px-3 py-1.5 text-xs text-white focus:border-red-500 focus:outline-none"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest block mb-1">Sub-tópicos / Conteúdos (digite um por linha):</label>
                    <textarea
                      value={lvl.sublevels.join('\n')}
                      onChange={(e) => {
                        const newLevels = [...editingLevels];
                        newLevels[index].sublevels = e.target.value.split('\n');
                        setEditingLevels(newLevels);
                      }}
                      rows={4}
                      placeholder="Conteúdo 1&#10;Conteúdo 2&#10;Conteúdo 3..."
                      className="w-full bg-panel border border-zinc-800 rounded-lg px-3 py-2 text-xs text-white focus:border-red-500 focus:outline-none font-mono"
                    />
                  </div>
                </div>
              ))}
              
              <button
                onClick={() => {
                  const newLevel = editingLevels.length > 0 ? Math.max(...editingLevels.map(l => l.level)) + 1 : 1;
                  setEditingLevels([...editingLevels, { level: newLevel, title: 'Novo Pilar', desc: 'Descrição', sublevels: ['Sub-tópico 1'] }]);
                }}
                className="w-full py-3 border border-dashed border-zinc-700 text-neutral-400 hover:text-white hover:bg-zinc-800 hover:border-zinc-500 rounded-xl transition font-bold text-xs flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4" /> Adicionar Novo Pilar
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-canvas border border-zinc-800 rounded-2xl p-6 md:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between pb-6 mb-8 border-b border-zinc-800 gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-red-400 font-semibold uppercase tracking-widest">{currentSubject.area}</span>
            </div>
            <h2 className="text-2xl font-bold text-white flex items-center gap-2 mt-1">
              {getSubjectIcon(currentSubject.iconName)} Matriz de {currentSubject.name}
            </h2>
            <p className="text-xs text-neutral-400 mt-1">
              Guia individual com os 11 Níveis e todos os conteúdos específicos em ordem de evolução TRI.
            </p>
          </div>

          <div className="flex items-center gap-2 bg-panel/80 px-4 py-2.5 rounded-2xl border border-zinc-800">
            <Sparkles className="w-4 h-4 text-red-500" />
            <div className="text-xs font-bold text-neutral-300">
              11 Níveis de Evolução
            </div>
          </div>
        </div>

        <div className="space-y-4">
          {currentSubject.levels.map((levelInfo) => {
            // Check search filter for sublevels
            const filteredSublevels = searchSublevel 
              ? levelInfo.sublevels.filter(s => s.toLowerCase().includes(searchSublevel.toLowerCase()))
              : levelInfo.sublevels;

            const isExpanded = expandedPillar === levelInfo.level || searchSublevel.length > 0;

            // Count seen sublevels in this level
            const levelSeenCount = levelInfo.sublevels.filter(sub => {
              const key = `${currentSubject.id}::${levelInfo.level}::${sub}`;
              return seenSublevels[key];
            }).length;

            const levelPercentage = levelInfo.sublevels.length > 0 
              ? Math.round((levelSeenCount / levelInfo.sublevels.length) * 100) 
              : 0;

            return (
              <motion.div
                key={levelInfo.level}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: levelInfo.level * 0.03 }}
                className="flex items-stretch gap-4 group"
              >
                <div className="flex flex-col items-center">
                  <div className={`w-10 h-10 shrink-0 border-2 rounded-full flex items-center justify-center text-sm font-bold transition-colors ${
                    levelInfo.level === 11 
                      ? 'bg-red-600 border-red-500 text-white' 
                      : levelSeenCount === levelInfo.sublevels.length && levelInfo.sublevels.length > 0
                        ? 'bg-emerald-600 border-emerald-500 text-white'
                        : 'bg-panel border-zinc-800 text-neutral-400 group-hover:border-red-500 group-hover:text-red-500'
                  }`}>
                    {levelSeenCount === levelInfo.sublevels.length && levelInfo.sublevels.length > 0 ? (
                      <Check className="w-5 h-5 stroke-[3]" />
                    ) : (
                      levelInfo.level
                    )}
                  </div>
                  {levelInfo.level < 11 && <div className="w-0.5 h-full bg-zinc-800 my-1 group-hover:bg-red-500/50 transition-colors"></div>}
                </div>
                
                <div className="flex-1 pb-6 pt-1">
                  <div 
                    onClick={() => setExpandedPillar(isExpanded && !searchSublevel ? null : levelInfo.level)}
                    className={`bg-panel/50 border rounded-2xl p-5 transition-all cursor-pointer ${
                      levelInfo.level === 11 
                        ? 'border-red-500/30 bg-red-950/10 hover:border-red-500/50' 
                        : 'border-zinc-800/80 hover:border-zinc-700 group-hover:bg-zinc-900'
                    }`}
                  >
                    <div className="flex justify-between items-start gap-4">
                      <div className="space-y-1 flex-1">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <span className={`text-[10px] font-semibold uppercase px-2 py-0.5 rounded ${
                            levelInfo.level === 11 ? 'bg-red-500/20 text-red-400 border border-red-500/30' : 'bg-zinc-800 text-neutral-400'
                          }`}>
                            Nível {levelInfo.level}
                          </span>
                          <span className="text-[10px] text-neutral-400 font-bold uppercase">
                            {levelInfo.sublevels.length} Conteúdos
                          </span>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            levelSeenCount > 0 ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-zinc-800/60 text-neutral-500'
                          }`}>
                            {levelSeenCount} / {levelInfo.sublevels.length} Vistos ({levelPercentage}%)
                          </span>
                        </div>
                        <h3 className="text-base font-semibold text-white mb-1">{levelInfo.title}</h3>
                        <p className="text-xs text-neutral-400 leading-relaxed">{levelInfo.desc}</p>

                        {/* Inline Micro Progress Bar for Level Evolution */}
                        <div className="w-full bg-zinc-800/80 h-1.5 rounded-full mt-3 overflow-hidden max-w-md">
                          <div 
                            className={`h-full rounded-full transition-all duration-500 ${
                              levelPercentage === 100 ? 'bg-emerald-500' : 'bg-red-500'
                            }`}
                            style={{ width: `${levelPercentage}%` }}
                          />
                        </div>
                      </div>
                      <ChevronDown className={`w-5 h-5 text-neutral-500 transition-transform shrink-0 ${isExpanded ? 'rotate-180' : ''}`} />
                    </div>

                    <AnimatePresence>
                      {isExpanded && (
                        <motion.div 
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="overflow-hidden"
                        >
                          {/* Individual Content Cards */}
                          <div className="mt-5 pt-4 border-t border-zinc-800/80 space-y-3">
                            <div className="flex items-center justify-between">
                              <div className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider flex items-center gap-1.5">
                                <CheckCircle2 className="w-3.5 h-3.5 text-red-500" /> Lista de Conteúdos Chave ({filteredSublevels.length}):
                              </div>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleQuickAddSublevel(levelInfo.level);
                                }}
                                className="px-2.5 py-1 bg-red-600/20 hover:bg-red-600/30 text-red-400 border border-red-500/30 rounded-lg text-[10px] font-bold transition flex items-center gap-1"
                              >
                                <Plus className="w-3 h-3" /> Adicionar Conteúdo
                              </button>
                            </div>

                            <div className="grid grid-cols-1 gap-2.5">
                              {filteredSublevels.map((sub, idx) => {
                                const key = `${currentSubject.id}::${levelInfo.level}::${sub}`;
                                const isSeen = !!seenSublevels[key];

                                // Check if user has topic or sessions matching this sublevel
                                const matchingTopic = topics.find(t => 
                                  t.name.toLowerCase() === sub.toLowerCase() ||
                                  sub.toLowerCase().includes(t.name.toLowerCase())
                                );
                                const matchingSessions = matchingTopic 
                                  ? fiveStepSessions.filter(s => s.topicId === matchingTopic.id)
                                  : [];
                                const lastSession = matchingSessions[matchingSessions.length - 1];
                                const validationScore = lastSession ? Math.round((lastSession.step5Correct / 20) * 100) : null;

                                return (
                                  <div 
                                    key={idx} 
                                    className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border transition-all ${
                                      isSeen 
                                        ? 'bg-emerald-950/10 border-emerald-500/30' 
                                        : 'bg-canvas border-zinc-800/80 hover:border-zinc-700'
                                    }`}
                                  >
                                    <div className="flex items-start gap-3 min-w-0 flex-1">
                                      <span className={`w-5 h-5 shrink-0 rounded-md flex items-center justify-center text-[10px] font-bold mt-0.5 ${
                                        isSeen 
                                          ? 'bg-emerald-500 text-zinc-950 font-bold' 
                                          : 'bg-red-500/10 text-red-400 border border-red-500/20'
                                      }`}>
                                        {isSeen ? <Check className="w-3.5 h-3.5 stroke-[3]" /> : idx + 1}
                                      </span>
                                      <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2 flex-wrap">
                                          <span className={`text-xs font-semibold ${isSeen ? 'text-emerald-300' : 'text-neutral-100'}`}>
                                            {sub}
                                          </span>
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleQuickEditSublevel(levelInfo.level, idx);
                                            }}
                                            className="p-1 text-neutral-500 hover:text-white transition"
                                            title="Editar Submatéria / Conteúdo"
                                          >
                                            <Edit2 className="w-3 h-3" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleQuickDeleteSublevel(levelInfo.level, idx);
                                            }}
                                            className="p-1 text-neutral-500 hover:text-red-400 transition"
                                            title="Excluir Submatéria"
                                          >
                                            <Trash2 className="w-3 h-3" />
                                          </button>
                                          {levelInfo.level <= 3 ? (
                                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-red-600/20 text-red-400 border border-red-500/30 flex items-center gap-1">
                                              🔥 Muito Alta
                                            </span>
                                          ) : levelInfo.level <= 6 ? (
                                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center gap-1">
                                              ⚡ Alta
                                            </span>
                                          ) : levelInfo.level <= 9 ? (
                                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400 border border-blue-500/30 flex items-center gap-1">
                                              🔹 Média
                                            </span>
                                          ) : (
                                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-zinc-800 text-neutral-400 border border-zinc-700 flex items-center gap-1">
                                              ⚪ Baixa
                                            </span>
                                          )}
                                          {isSeen && (
                                            <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                                              VISTO
                                            </span>
                                          )}
                                          {validationScore !== null && (
                                            <span className={`text-[9px] font-bold px-1.5 py-0.2 rounded ${
                                              validationScore >= 75 ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'
                                            }`}>
                                              Validação: {validationScore}%
                                            </span>
                                          )}
                                        </div>
                                      </div>
                                    </div>

                                    {/* Action Buttons for each content item */}
                                    <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                                      {/* Visto Toggle Button */}
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          toggleSeen(key);
                                        }}
                                        className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 ${
                                          isSeen
                                            ? 'bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/40'
                                            : 'bg-panel hover:bg-zinc-800 text-neutral-400 hover:text-white border border-zinc-800'
                                        }`}
                                      >
                                        <Eye className={`w-3.5 h-3.5 ${isSeen ? 'text-emerald-400' : 'text-neutral-400'}`} />
                                        {isSeen ? 'Visto ✓' : 'Marcar Visto'}
                                      </button>

                                      {/* Método 5 Etapas Button */}
                                      <button
                                        type="button"
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          onStartMethodForSublevel(sub, currentSubject.name, levelInfo.level);
                                        }}
                                        className="px-3 py-1.5 bg-red-600/10 hover:bg-red-600/20 text-red-400 hover:text-red-300 rounded-lg text-xs font-bold border border-red-500/30 transition-all flex items-center gap-1.5 shadow-sm"
                                      >
                                        <Zap className="w-3.5 h-3.5 text-red-500" /> Método 5 Etapas
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
        )}

      {/* MODAL CONFIGURAÇÃO DOS TIMERS DAS 5 ETAPAS */}
      <AnimatePresence>
        {showPillarsTimerModal && (
          <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-canvas border border-amber-500/30 rounded-2xl p-6 md:p-8 max-w-lg w-full space-y-6 shadow-sm relative"
            >
              <button 
                onClick={() => setShowPillarsTimerModal(false)}
                className="absolute top-6 right-6 text-neutral-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>

              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Zap className="w-5 h-5 text-amber-400" />
                  <h3 className="text-xl font-bold text-white">Editar Timers do Método 5 Etapas</h3>
                </div>
                <p className="text-xs text-neutral-400">
                  Ajuste o tempo em minutos para cada uma das 5 etapas do ciclo ativo de estudo.
                </p>
              </div>

              <div className="space-y-3 pt-2">
                {[
                  { step: 1, name: "Etapa 1: Leitura Ativa / Vídeo Base", defaultMin: 12 },
                  { step: 2, name: "Etapa 2: Técnica Feynman (Explicação)", defaultMin: 6 },
                  { step: 3, name: "Etapa 3: Aplicação Inicial (10 Questões)", defaultMin: 10 },
                  { step: 4, name: "Etapa 4: Fixação Intermediária (10 Questões)", defaultMin: 10 },
                  { step: 5, name: "Etapa 5: Validação TRI (20 Questões)", defaultMin: 20 },
                ].map((item) => {
                  const currentSec = stepDurations[item.step] || (item.defaultMin * 60);
                  const currentMin = Math.round(currentSec / 60);

                  return (
                    <div key={item.step} className="p-3.5 bg-panel border border-zinc-800 rounded-xl flex items-center justify-between gap-4">
                      <div>
                        <span className="text-xs font-bold text-white block">{item.name}</span>
                        <span className="text-[10px] text-neutral-400 font-mono">{currentSec} segundos configurados</span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <input
                          type="number"
                          min="1"
                          max="120"
                          value={currentMin}
                          onChange={(e) => {
                            const val = Number(e.target.value) || 1;
                            const updated = { ...stepDurations, [item.step]: Math.round(val * 60) };
                            saveTimerDurations(updated);
                          }}
                          className="w-16 px-2.5 py-1.5 bg-canvas border border-zinc-700 rounded-xl text-xs font-bold text-amber-400 text-center"
                        />
                        <span className="text-xs text-neutral-400 font-bold">min</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              <button
                onClick={() => setShowPillarsTimerModal(false)}
                className="w-full py-3 bg-amber-500 hover:bg-amber-600 text-zinc-950 font-bold text-xs uppercase tracking-wider rounded-xl transition shadow-lg shadow-amber-500/20"
              >
                Salvar Configuração de Tempos
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

