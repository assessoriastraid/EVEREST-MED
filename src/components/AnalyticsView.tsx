import React, { useState } from 'react';
import { StudyTopic, ErrorEntry, FiveStepSession } from '../types';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine, 
  LineChart, Line, AreaChart, Area, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar
} from 'recharts';
import { TrendingUp, Target, BookOpen, AlertTriangle, Award, CheckCircle, BarChart3, Zap, ShieldCheck, Flame, Compass, Sparkles } from 'lucide-react';
import { QuestionsTrackerModule } from './QuestionsTrackerModule';
import { useGlobalSync } from '../utils/sync';

interface AnalyticsViewProps {
  topics: StudyTopic[];
  errorBank: ErrorEntry[];
  fiveStepSessions: FiveStepSession[];
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ topics, errorBank, fiveStepSessions }) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'radar' | 'subjects' | 'errors'>('overview');
  const [, setSyncTick] = useState(0);

  useGlobalSync(() => {
    setSyncTick(prev => prev + 1);
  });

  // Process topics by subject
  const subjects = ['Matemática', 'Ciências da Natureza', 'Ciências Humanas', 'Linguagens', 'Redação', 'Inglês'];
  
  const progressData = subjects.map(subject => {
    const subjectTopics = topics.filter(t => t.subjectName === subject);
    const total = subjectTopics.length;
    const dominated = subjectTopics.filter(t => t.status === 'Dominado').length;
    const pending = total - dominated;
    const percentage = total > 0 ? Math.round((dominated / total) * 100) : 0;

    return {
      name: subject.split(' ')[0], // short name
      fullName: subject,
      Total: total,
      Dominado: dominated,
      Pendente: pending,
      Percentage: percentage
    };
  });

  // Calculate dynamic Evolution %
  const overallDominado = topics.filter(t => t.status === 'Dominado').length;
  const overallTotal = topics.length > 0 ? topics.length : 1;
  const overallPercentage = Math.round((overallDominado / overallTotal) * 100);

  const totalErrors = errorBank.length;
  const resolvedErrors = errorBank.filter(e => e.resolved).length;
  const errorResolutionRate = totalErrors > 0 ? Math.round((resolvedErrors / totalErrors) * 100) : 100;

  // Dynamic evolution rate formula combining topic mastery, error resolution, and study cycle consistency
  const dynamicEvolutionRate = Math.min(
    99,
    Math.max(12, Math.round((overallPercentage * 0.5) + (errorResolutionRate * 0.3) + Math.min(30, fiveStepSessions.length * 3)))
  );

  // Radar Chart Data for Performance Radar
  const radarData = [
    { subject: 'Matemática', Domínio: progressData.find(p => p.fullName === 'Matemática')?.Percentage || 40, Goal: 85 },
    { subject: 'Biologia', Domínio: 75, Goal: 85 },
    { subject: 'Física', Domínio: 60, Goal: 85 },
    { subject: 'Química', Domínio: 65, Goal: 85 },
    { subject: 'Humanas', Domínio: progressData.find(p => p.fullName === 'Ciências Humanas')?.Percentage || 80, Goal: 85 },
    { subject: 'Linguagens', Domínio: progressData.find(p => p.fullName === 'Linguagens')?.Percentage || 70, Goal: 85 },
    { subject: 'Redação', Domínio: progressData.find(p => p.fullName === 'Redação')?.Percentage || 90, Goal: 90 },
  ];

  const errorsData = subjects.map(subject => {
    const subjectToArea: Record<string, string[]> = {
      'Matemática': ['Matemática e suas Tecnologias'],
      'Ciências da Natureza': ['Ciências da Natureza e suas Tecnologias'],
      'Ciências Humanas': ['Ciências Humanas e suas Tecnologias'],
      'Linguagens': ['Linguagens, Códigos e suas Tecnologias'],
      'Redação': ['Redação'],
      'Inglês': ['Linguagens, Códigos e suas Tecnologias']
    };
    
    const areas = subjectToArea[subject] || [];
    const subjectErrors = errorBank.filter(e => areas.includes(e.area));
    const resolved = subjectErrors.filter(e => e.resolved).length;
    const unresolved = subjectErrors.length - resolved;
    return {
      name: subject.split(' ')[0],
      Resolvidos: resolved,
      Pendentes: unresolved,
    };
  });

  return (
    <div className="space-y-8">
      {/* Dynamic Evolution Highlight Banner */}
      <div className="screen-intro p-5 sm:p-7 bg-gradient-to-br from-red-950/40 via-zinc-950 to-zinc-900 border border-red-500/30 rounded-2xl shadow-sm relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
        <div className="absolute top-0 right-0 w-80 h-80 bg-red-600/10 rounded-full blur-3xl pointer-events-none" />

        <div className="space-y-2 z-10 max-w-xl">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-red-500/15 text-red-400 border border-red-500/30 text-[10px] font-bold uppercase tracking-wider">
            <Flame className="w-3.5 h-3.5 text-red-500 animate-pulse" /> Taxa de Crescimento e Constância
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight leading-tight">
            Você está evoluindo <span className="text-red-500 tabular-nums">+{dynamicEvolutionRate}%</span>
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 font-medium leading-relaxed">
            Veja o que está indo bem e o que precisa de mais atenção nos seus estudos.
          </p>
        </div>

        <div className="z-10 bg-panel/90 border border-zinc-800 p-4 rounded-2xl text-center shadow-lg min-w-[170px] w-full md:w-auto shrink-0">
          <div className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest mb-0.5">Evolução Geral</div>
          <div className="text-3xl sm:text-4xl font-bold text-white tabular-nums tracking-tight">
            +{dynamicEvolutionRate}%
          </div>
          <div className="text-[10px] font-semibold text-emerald-400 mt-1.5 bg-emerald-950/80 border border-emerald-800/60 px-2 py-0.5 rounded-full inline-block">
            ▲ Em Alta Constante
          </div>
        </div>
      </div>

      {/* Questions Tracker Module (Daily, Total & History) */}
      <QuestionsTrackerModule />

      {/* KPI Top Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-4 rounded-2xl bg-canvas border border-zinc-800/80 flex items-center gap-3">
          <div className="p-2.5 bg-red-600/10 text-red-500 rounded-xl border border-red-500/20 shrink-0">
            <Target className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-base sm:text-lg font-bold text-white tabular-nums truncate">{overallDominado} Tópicos</div>
            <div className="text-[10px] sm:text-[11px] text-zinc-400 font-medium truncate">Dominados no Edital</div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-canvas border border-zinc-800/80 flex items-center gap-3">
          <div className="p-2.5 bg-emerald-500/10 text-emerald-400 rounded-xl border border-emerald-500/20 shrink-0">
            <ShieldCheck className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-base sm:text-lg font-bold text-white tabular-nums truncate">{resolvedErrors}/{totalErrors}</div>
            <div className="text-[10px] sm:text-[11px] text-zinc-400 font-medium truncate">Erros Corrigidos</div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-canvas border border-zinc-800/80 flex items-center gap-3">
          <div className="p-2.5 bg-amber-500/10 text-amber-400 rounded-xl border border-amber-500/20 shrink-0">
            <Zap className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-base sm:text-lg font-bold text-white tabular-nums truncate">{fiveStepSessions.length}</div>
            <div className="text-[10px] sm:text-[11px] text-zinc-400 font-medium truncate">Ciclos Concluídos</div>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-canvas border border-zinc-800/80 flex items-center gap-3">
          <div className="p-2.5 bg-blue-500/10 text-blue-400 rounded-xl border border-blue-500/20 shrink-0">
            <BarChart3 className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-base sm:text-lg font-bold text-white tabular-nums truncate">80% Meta</div>
            <div className="text-[10px] sm:text-[11px] text-zinc-400 font-medium truncate">Segurança Medicina</div>
          </div>
        </div>
      </div>

      {/* Navigation Tabs for Organized View */}
      <div className="flex items-center gap-2 border-b border-zinc-800/80 pb-2 overflow-x-auto no-scrollbar">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === 'overview'
              ? 'bg-red-600 text-white shadow-lg shadow-red-600/20'
              : 'bg-panel/80 text-zinc-400 hover:text-white border border-zinc-800'
          }`}
        >
          Visão Geral
        </button>
        <button
          onClick={() => setActiveTab('radar')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap ${
            activeTab === 'radar'
              ? 'bg-red-600 text-white shadow-lg shadow-red-600/20'
              : 'bg-panel/80 text-zinc-400 hover:text-white border border-zinc-800'
          }`}
        >
          <Compass className="w-3.5 h-3.5" /> Gráfico Radar de Competências
        </button>
        <button
          onClick={() => setActiveTab('subjects')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === 'subjects'
              ? 'bg-red-600 text-white shadow-lg shadow-red-600/20'
              : 'bg-panel/80 text-zinc-400 hover:text-white border border-zinc-800'
          }`}
        >
          Domínio por Matéria
        </button>
        <button
          onClick={() => setActiveTab('errors')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
            activeTab === 'errors'
              ? 'bg-red-600 text-white shadow-lg shadow-red-600/20'
              : 'bg-panel/80 text-zinc-400 hover:text-white border border-zinc-800'
          }`}
        >
          Banco de Erros
        </button>
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Progress Chart */}
          <div className="bg-canvas border border-zinc-800 rounded-2xl p-6 relative overflow-hidden shadow-sm">
            <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2">
              <Target className="w-5 h-5 text-red-500" /> Domínio por Matéria (%)
            </h2>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={progressData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                  <XAxis dataKey="name" stroke="#a1a1aa" fontSize={11} tickLine={false} axisLine={false} />
                  <YAxis stroke="#a1a1aa" fontSize={11} tickLine={false} axisLine={false} domain={[0, 100]} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#18181b', borderColor: '#3f3f46', borderRadius: '12px' }}
                    itemStyle={{ color: '#f4f4f5', fontWeight: 'bold' }}
                  />
                  <ReferenceLine y={80} stroke="#ef4444" strokeDasharray="3 3" label={{ position: 'top', value: 'Meta (80%)', fill: '#ef4444', fontSize: 11, fontWeight: 'bold' }} />
                  <Bar dataKey="Percentage" name="Domínio %" fill="#ef4444" radius={[6, 6, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Radar Preview in Overview */}
          <div className="bg-canvas border border-zinc-800 rounded-2xl p-6 shadow-sm relative overflow-hidden">
            <h2 className="text-base font-bold text-white mb-2 flex items-center gap-2">
              <Compass className="w-5 h-5 text-red-500" /> Raio-X Radar de Competências
            </h2>
            <p className="text-xs text-neutral-400 mb-4">Equilíbrio de rendimento em todas as áreas do conhecimento ENEM.</p>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
                  <PolarGrid stroke="#27272a" />
                  <PolarAngleAxis dataKey="subject" stroke="#a1a1aa" fontSize={11} tickLine={false} />
                  <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="#3f3f46" fontSize={9} />
                  <Radar name="Seu Domínio %" dataKey="Domínio" stroke="#ef4444" fill="#ef4444" fillOpacity={0.5} />
                  <Radar name="Meta Medicina" dataKey="Goal" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.15} strokeDasharray="3 3" />
                  <Tooltip contentStyle={{ backgroundColor: '#18181b', borderColor: '#3f3f46', borderRadius: '12px', fontSize: '11px' }} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: RADAR CHART FOCUS */}
      {activeTab === 'radar' && (
        <div className="bg-canvas border border-zinc-800 rounded-2xl p-6 md:p-8 shadow-sm space-y-6">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
            <div>
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Compass className="w-6 h-6 text-red-500" /> Análise Multidimensional (Gráfico Radar)
              </h2>
              <p className="text-xs text-neutral-400 mt-1">
                Visualização radial do seu equilíbrio entre as matérias para evitar pontos cegos na prova.
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-bold">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded bg-red-500/60 border border-red-500" /> Seu Rendimento
              </div>
              <div className="flex items-center gap-1.5 text-amber-400">
                <span className="w-3 h-3 rounded bg-amber-500/20 border border-amber-500" /> Meta Medicina (85%+)
              </div>
            </div>
          </div>

          <div className="h-96 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
                <PolarGrid stroke="#27272a" />
                <PolarAngleAxis dataKey="subject" stroke="#e4e4e7" fontSize={12} tickLine={false} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} stroke="#52525b" fontSize={10} />
                <Radar name="Seu Rendimento Atual %" dataKey="Domínio" stroke="#ef4444" fill="#ef4444" fillOpacity={0.6} />
                <Radar name="Meta Recomendada" dataKey="Goal" stroke="#f59e0b" fill="#f59e0b" fillOpacity={0.2} strokeDasharray="3 3" />
                <Tooltip contentStyle={{ backgroundColor: '#18181b', borderColor: '#3f3f46', borderRadius: '12px' }} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* TAB 3: SUBJECTS DETAIL */}
      {activeTab === 'subjects' && (
        <div className="bg-canvas border border-zinc-800 rounded-2xl p-6 shadow-sm">
          <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-red-500" /> Detalhamento: Dominados vs Pendentes
          </h2>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={progressData} margin={{ top: 20, right: 30, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#27272a" vertical={false} />
                <XAxis dataKey="fullName" stroke="#a1a1aa" fontSize={11} tickLine={false} axisLine={false} />
                <YAxis stroke="#a1a1aa" fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#18181b', borderColor: '#3f3f46', borderRadius: '12px' }}
                  itemStyle={{ fontWeight: 'bold' }}
                />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Dominado" stackId="a" fill="#ef4444" radius={[0, 0, 4, 4]} maxBarSize={45} />
                <Bar dataKey="Pendente" stackId="a" fill="#3f3f46" radius={[4, 4, 0, 0]} maxBarSize={45} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* TAB 4: ERRORS DETAIL */}
      {activeTab === 'errors' && (
        <div className="bg-canvas border border-zinc-800 rounded-2xl p-6 shadow-sm space-y-4">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-500" /> Visão Completa de Resolução de Erros
          </h2>
          <p className="text-xs text-neutral-400">Total de lacunas catalogadas no Banco de Erros e status de superação.</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <div className="p-4 bg-panel border border-zinc-800 rounded-2xl text-center">
              <div className="text-2xl font-bold text-white">{totalErrors}</div>
              <div className="text-xs text-neutral-400 mt-1">Erros Registrados</div>
            </div>
            <div className="p-4 bg-panel border border-zinc-800 rounded-2xl text-center">
              <div className="text-2xl font-bold text-emerald-400">{resolvedErrors}</div>
              <div className="text-xs text-neutral-400 mt-1">Erros Superados / Entendidos</div>
            </div>
            <div className="p-4 bg-panel border border-zinc-800 rounded-2xl text-center">
              <div className="text-2xl font-bold text-red-400">{totalErrors - resolvedErrors}</div>
              <div className="text-xs text-neutral-400 mt-1">Revisões Pendentes</div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
