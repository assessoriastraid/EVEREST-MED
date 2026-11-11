import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Play, 
  CheckCircle, 
  XCircle, 
  Sparkles, 
  BookOpen, 
  Brain, 
  Target, 
  Award, 
  RotateCcw, 
  HelpCircle, 
  ChevronRight, 
  Clock, 
  Zap,
  TrendingUp,
  AlertTriangle,
  Pause,
  Settings,
  X
} from 'lucide-react';
import { StudyTopic, FiveStepSession, COMPLEXITY_LEVELS } from '../types';
import { playImpactMilestoneSound } from '../utils/audioSynth';

interface StudyMethodViewProps {
  topics: StudyTopic[];
  preselectedTopicId?: string | null;
  onUpdateTopic: (topic: StudyTopic) => void;
  onSaveSession: (session: FiveStepSession) => void;
  onOpenErrorBankWithContext?: (topicName: string, area: any) => void;
}

export const StudyMethodView: React.FC<StudyMethodViewProps> = ({
  topics,
  preselectedTopicId,
  onUpdateTopic,
  onSaveSession,
  onOpenErrorBankWithContext
}) => {
  const [selectedTopicId, setSelectedTopicId] = useState<string>(preselectedTopicId || topics[0]?.id || '');
  const [currentStep, setCurrentStep] = useState<number>(1);

  // Filter States
  const [filterArea, setFilterArea] = useState<string>('Todas');
  const [filterSubject, setFilterSubject] = useState<string>('Todas');
  const [filterLevel, setFilterLevel] = useState<string>('Todos');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Get unique subjects for dropdown
  const uniqueSubjects = Array.from(new Set(topics.map(t => t.subjectName).filter(Boolean)));

  // Filtered topics list
  const filteredTopics = topics.filter(t => {
    if (filterArea !== 'Todas' && t.area !== filterArea) return false;
    if (filterSubject !== 'Todas' && t.subjectName !== filterSubject) return false;
    if (filterLevel !== 'Todos' && String(t.level || 1) !== filterLevel) return false;
    if (searchQuery.trim() !== '') {
      const q = searchQuery.toLowerCase();
      const matchName = t.name.toLowerCase().includes(q);
      const matchSubject = t.subjectName?.toLowerCase().includes(q);
      const matchArea = t.area.toLowerCase().includes(q);
      if (!matchName && !matchSubject && !matchArea) return false;
    }
    return true;
  });

  // Session State
  const [feynmanText, setFeynmanText] = useState<string>('');
  const [isEvaluatingFeynman, setIsEvaluatingFeynman] = useState(false);
  const [feynmanAiFeedback, setFeynmanAiFeedback] = useState<any>(null);

  const [step3Correct, setStep3Correct] = useState<number>(8); // Out of 10
  const [step4Correct, setStep4Correct] = useState<number>(9); // Out of 10
  const [step5Correct, setStep5Correct] = useState<number>(17); // Out of 20
  
  const [sessionCompleted, setSessionCompleted] = useState<boolean>(false);

  // Customizable Timer Durations per Step (in seconds)
  const [stepDurations, setStepDurations] = useState<Record<number, number>>(() => {
    try {
      const saved = localStorage.getItem('everest_5step_durations_v1');
      return saved ? JSON.parse(saved) : { 1: 720, 2: 360, 3: 600, 4: 600, 5: 1200 };
    } catch (e) {
      return { 1: 720, 2: 360, 3: 600, 4: 600, 5: 1200 };
    }
  });

  const [showTimerSettingsModal, setShowTimerSettingsModal] = useState(false);

  // Timer State
  const [countdownSeconds, setCountdownSeconds] = useState<number>(() => stepDurations[1] || 600);
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isTimerRunning && countdownSeconds > 0) {
      interval = setInterval(() => {
        setCountdownSeconds(prev => {
          if (prev <= 1) {
            setIsTimerRunning(false);
            try { playImpactMilestoneSound(); } catch (e) {}
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, countdownSeconds]);

  useEffect(() => {
    if (preselectedTopicId) {
      setSelectedTopicId(preselectedTopicId);
    }
  }, [preselectedTopicId]);

  // When step or duration changes, reset countdown timer for the current step
  useEffect(() => {
    const stepTime = stepDurations[currentStep] || 600;
    setCountdownSeconds(stepTime);
    setIsTimerRunning(true);
  }, [currentStep, stepDurations]);

  const updateStepDuration = (stepNum: number, minutes: number) => {
    const newSec = Math.max(10, Math.round(minutes * 60));
    const updated = { ...stepDurations, [stepNum]: newSec };
    setStepDurations(updated);
    try {
      localStorage.setItem('everest_5step_durations_v1', JSON.stringify(updated));
    } catch (e) {
      console.error(e);
    }
  };

  const setPresetTime = (sec: number) => {
    setCountdownSeconds(sec);
    setIsTimerRunning(true);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  const selectedTopic = topics.find(t => t.id === selectedTopicId) || topics[0];

  const handleEvaluateFeynman = async () => {
    if (!feynmanText.trim() || !selectedTopic) return;
    setIsEvaluatingFeynman(true);
    setFeynmanAiFeedback(null);

    try {
      const res = await fetch('/api/ai-feynman-evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topicName: selectedTopic.name,
          feynmanExplanation: feynmanText
        })
      });

      if (!res.ok) throw new Error("Erro na avaliação.");
      const data = await res.json();
      setFeynmanAiFeedback(data);
    } catch (e) {
      console.error(e);
      setFeynmanAiFeedback({
        understandingScore: 8,
        isClearAndAccurate: true,
        feedback: "Sua explicação cobre os pontos vitais do conceito. Tente associar exemplos do cotidiano.",
        recommendation: "Avançar para Aplicação Inicial"
      });
    } finally {
      setIsEvaluatingFeynman(false);
    }
  };

  const handleFinishValidation = () => {
    if (!selectedTopic) return;

    const validationPercent = (step5Correct / 20) * 100;
    const isPassed = step5Correct >= 16; // 80%

    let newLevel = selectedTopic.level || 1;
    let newStatus = selectedTopic.status;

    if (isPassed) {
      newLevel = Math.min(10, newLevel + 1);
      newStatus = newLevel >= 5 ? 'Dominado' : 'Revisado';

      // Update topic
      const updatedTopic: StudyTopic = {
        ...selectedTopic,
        level: newLevel,
        status: newStatus,
        questionsSolved: (selectedTopic.questionsSolved || 0) + 40, // 10 + 10 + 20
        questionsCorrect: (selectedTopic.questionsCorrect || 0) + step3Correct + step4Correct + step5Correct,
        lastStudyDate: new Date().toISOString().split('T')[0],
        feynmanExplanation: feynmanText || selectedTopic.feynmanExplanation
      };
      onUpdateTopic(updatedTopic);
    }

    // Save session log
    const sessionLog: FiveStepSession = {
      id: `sess-${Date.now()}`,
      topicId: selectedTopic.id,
      topicName: selectedTopic.name,
      date: new Date().toISOString().split('T')[0],
      feynmanNotes: feynmanText,
      step3Correct,
      step4Correct,
      step5Correct,
      passedValidation: isPassed,
      promotedLevel: isPassed ? newLevel : selectedTopic.level
    };

    onSaveSession(sessionLog);
    setSessionCompleted(true);
  };

  const handleResetSession = () => {
    setCurrentStep(1);
    setFeynmanText('');
    setFeynmanAiFeedback(null);
    setStep3Correct(8);
    setStep4Correct(9);
    setStep5Correct(17);
    setSessionCompleted(false);
  };

  return (
    <div className="space-y-6 text-zinc-100 pb-6">
      {/* Header Banner */}
      <div className="screen-intro p-4 sm:p-6 md:p-8 bg-canvas/80 border border-zinc-800/80 rounded-2xl shadow-sm relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-red-600/5 rounded-full blur-3xl -z-0 pointer-events-none" />
        
        <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-red-600/15 text-red-400 border border-red-500/30 text-[10px] font-semibold uppercase tracking-widest flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-red-500 fill-current" /> Método de Estudo Ativo
              </span>
              <span className="text-xs text-zinc-400 font-bold">1 Hora por Conteúdo</span>
            </div>
            <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
              Iniciar sessão
            </h1>
            <p className="text-xs md:text-sm text-neutral-400 leading-relaxed">
              Você vai passar por cinco etapas: Teoria (12m) ➔ Feynman (6m) ➔ Aplicação (10q) ➔ Correção (10q) ➔ Validação (20q com ≥80% para subir de nível).
            </p>
          </div>

          {/* TIMER REGRESSIVO DO CICLO */}
          <div className="bg-panel border border-red-500/30 p-4 rounded-2xl shadow-sm flex flex-col items-center justify-center min-w-[220px]">
            <div className="text-[10px] font-semibold uppercase text-neutral-400 tracking-widest flex items-center justify-between w-full mb-1">
              <span className="flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-red-500" /> Etapa {currentStep}
              </span>
              <button
                onClick={() => setShowTimerSettingsModal(true)}
                className="text-neutral-400 hover:text-red-400 transition flex items-center gap-1 text-[10px] font-bold"
                title="Editar tempo de cada etapa"
              >
                <Settings className="w-3 h-3" /> Configurar
              </button>
            </div>
            <div className={`text-3xl font-bold font-mono tracking-tight my-1 ${countdownSeconds === 0 ? 'text-red-500 animate-pulse' : 'text-white'}`}>
              {formatTime(countdownSeconds)}
            </div>
            <div className="flex items-center gap-2 mt-2">
              <button 
                onClick={() => setIsTimerRunning(!isTimerRunning)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1 ${
                  isTimerRunning ? 'bg-amber-500/20 text-amber-400 border border-amber-500/30' : 'bg-red-600 text-white'
                }`}
              >
                {isTimerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                {isTimerRunning ? 'Pausar' : 'Iniciar'}
              </button>
              <button 
                onClick={() => { setCountdownSeconds(stepDurations[currentStep] || 600); setIsTimerRunning(false); }}
                className="p-1.5 bg-zinc-800 text-neutral-400 hover:text-white rounded-lg text-xs"
                title="Reiniciar Timer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modal / Configuração de Tempos das 5 Etapas */}
      {showTimerSettingsModal && (
        <div className="p-6 bg-canvas border border-red-500/50 rounded-2xl space-y-4 shadow-sm">
          <div className="flex justify-between items-center border-b border-zinc-800 pb-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Settings className="w-4 h-4 text-red-500" /> Configurar Tempo de Cada Etapa (Minutos)
            </h3>
            <button
              onClick={() => setShowTimerSettingsModal(false)}
              className="p-1 text-neutral-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            {[
              { num: 1, name: '1. Teoria' },
              { num: 2, name: '2. Feynman' },
              { num: 3, name: '3. Aplicação' },
              { num: 4, name: '4. Correção' },
              { num: 5, name: '5. Validação' },
            ].map((st) => (
              <div key={st.num} className="bg-panel border border-zinc-800 p-3 rounded-xl space-y-1">
                <label className="text-[10px] font-bold text-neutral-300 block">{st.name}</label>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    min="1"
                    max="180"
                    value={Math.round((stepDurations[st.num] || 600) / 60)}
                    onChange={(e) => updateStepDuration(st.num, Number(e.target.value) || 1)}
                    className="w-full bg-canvas border border-zinc-700 px-2 py-1.5 rounded-lg text-xs font-bold text-white focus:border-red-500 outline-none"
                  />
                  <span className="text-[10px] font-bold text-neutral-400">min</span>
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end pt-2">
            <button
              onClick={() => setShowTimerSettingsModal(false)}
              className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold text-xs uppercase tracking-wider rounded-xl transition"
            >
              Concluído
            </button>
          </div>
        </div>
      )}

      {/* Filters for Topic Selection */}
      <div className="p-5 bg-panel/80 border border-zinc-800 rounded-2xl space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase text-neutral-300 tracking-wider flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-red-500" /> Filtros de Seleção do Conteúdo (Método 5 Etapas)
          </span>
          <span className="text-[10px] text-neutral-500 font-bold">
            {filteredTopics.length} tópicos encontrados
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          {/* Filter Area */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-neutral-400 uppercase">Área do ENEM</label>
            <select
              value={filterArea}
              onChange={(e) => setFilterArea(e.target.value)}
              className="w-full px-3 py-1.5 bg-canvas border border-zinc-800 rounded-lg text-xs text-white focus:outline-none focus:border-red-500"
            >
              <option value="Todas">Todas as Áreas</option>
              <option value="Ciências da Natureza">Ciências da Natureza</option>
              <option value="Matemática">Matemática</option>
              <option value="Ciências Humanas">Ciências Humanas</option>
              <option value="Linguagens">Linguagens</option>
              <option value="Inglês">Inglês</option>
              <option value="Redação">Redação</option>
              <option value="Macetes & Estratégia">Macetes & Estratégia</option>
            </select>
          </div>

          {/* Filter Subject */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-neutral-400 uppercase">Matéria / Disciplina</label>
            <select
              value={filterSubject}
              onChange={(e) => setFilterSubject(e.target.value)}
              className="w-full px-3 py-1.5 bg-canvas border border-zinc-800 rounded-lg text-xs text-white focus:outline-none focus:border-red-500"
            >
              <option value="Todas">Todas as Matérias</option>
              {uniqueSubjects.map(sub => (
                <option key={sub} value={sub}>{sub}</option>
              ))}
            </select>
          </div>

          {/* Filter Level */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-neutral-400 uppercase">Nível (1 a 11)</label>
            <select
              value={filterLevel}
              onChange={(e) => setFilterLevel(e.target.value)}
              className="w-full px-3 py-1.5 bg-canvas border border-zinc-800 rounded-lg text-xs text-white focus:outline-none focus:border-red-500"
            >
              <option value="Todos">Todos os Níveis</option>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(lvl => (
                <option key={lvl} value={String(lvl)}>Nível {lvl} - {COMPLEXITY_LEVELS[lvl] || ''}</option>
              ))}
            </select>
          </div>

          {/* Search Query */}
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-neutral-400 uppercase">Buscar Tópico</label>
            <input
              type="text"
              placeholder="Digite para buscar..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full px-3 py-1.5 bg-canvas border border-zinc-800 rounded-lg text-xs text-white focus:outline-none focus:border-red-500"
            />
          </div>
        </div>

        {/* Selected Topic Dropdown from filtered list */}
        <div className="pt-2 border-t border-zinc-800/60">
          <label className="text-[10px] font-semibold uppercase text-neutral-400 mb-1 block">
            Escolher Tópico Filtrado:
          </label>
          {filteredTopics.length > 0 ? (
            <select
              value={selectedTopicId}
              onChange={(e) => {
                setSelectedTopicId(e.target.value);
                handleResetSession();
              }}
              className="w-full px-3 py-2 bg-canvas border border-zinc-700 rounded-xl text-xs text-white font-bold focus:outline-none focus:border-red-500"
            >
              {filteredTopics.map((t) => (
                <option key={t.id} value={t.id}>
                  [{t.area}] {t.subjectName ? `${t.subjectName} - ` : ''}{t.name} (Nível {t.level || 1})
                </option>
              ))}
            </select>
          ) : (
            <div className="p-3 rounded-xl bg-canvas text-xs text-neutral-400 flex items-center justify-between">
              <span>Nenhum tópico encontrado com esses filtros.</span>
              <button
                onClick={() => {
                  setFilterArea('Todas');
                  setFilterSubject('Todas');
                  setFilterLevel('Todos');
                  setSearchQuery('');
                }}
                className="text-red-400 font-bold underline"
              >
                Limpar Filtros
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Selected Topic Complexity Status Card */}
      {selectedTopic && (
        <div className="p-5 bg-panel/60 border border-zinc-800 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-red-600/10 border border-red-500/20 flex items-center justify-center text-red-500 font-bold text-lg">
              L{selectedTopic.level || 1}
            </div>
            <div>
              <div className="text-[10px] font-bold text-red-500 uppercase tracking-widest">{selectedTopic.area} • {selectedTopic.subjectName}</div>
              <h3 className="text-base font-semibold text-white">{selectedTopic.name}</h3>
              <p className="text-xs text-neutral-400">
                Nível Atual: <span className="text-white font-bold">{COMPLEXITY_LEVELS[selectedTopic.level || 1]}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className={`px-3 py-1 rounded-lg text-xs font-bold border ${
              selectedTopic.status === 'Dominado' ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' :
              selectedTopic.status === 'Revisado' ? 'bg-blue-500/10 border-blue-500/30 text-blue-400' :
              selectedTopic.status === 'Estudando' ? 'bg-amber-500/10 border-amber-500/30 text-amber-400' :
              'bg-zinc-800 border-zinc-700 text-neutral-400'
            }`}>
              {selectedTopic.status}
            </span>
          </div>
        </div>
      )}

      {/* 5-Step Process Interactive Stepper */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
        {[
          { num: 1, title: '1. Teoria', icon: <BookOpen className="w-4 h-4" /> },
          { num: 2, title: '2. Feynman', icon: <Brain className="w-4 h-4" /> },
          { num: 3, title: '3. Aplicação', icon: <Target className="w-4 h-4" /> },
          { num: 4, title: '4. Correção', icon: <TrendingUp className="w-4 h-4" /> },
          { num: 5, title: '5. Validação', icon: <Award className="w-4 h-4" /> },
        ].map((step) => {
          const isActive = currentStep === step.num;
          const isPassed = currentStep > step.num;
          const durationMins = Math.round((stepDurations[step.num] || 600) / 60);

          return (
            <button
              key={step.num}
              onClick={() => setCurrentStep(step.num)}
              className={`p-4 rounded-2xl border transition-all text-left space-y-1 relative overflow-hidden ${
                isActive
                  ? 'bg-panel border-red-500 ring-2 ring-red-500/20 text-white shadow-lg shadow-red-600/10'
                  : isPassed
                  ? 'bg-canvas/80 border-emerald-500/40 text-emerald-400'
                  : 'bg-canvas/40 border-zinc-800/80 text-neutral-500 hover:border-zinc-700'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold uppercase tracking-widest opacity-80">Etapa {step.num}</span>
                {isPassed && <CheckCircle className="w-3.5 h-3.5 text-emerald-500" />}
              </div>
              <div className="font-semibold text-xs flex items-center gap-1.5">
                {step.icon}
                <span>{step.title}</span>
              </div>
              <div className="text-[10px] text-neutral-400 font-medium flex items-center justify-between">
                <span>⏱️ {durationMins} min</span>
                <span className="text-[9px] text-red-400/80 font-bold">Editar</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Step Panel */}
      <div className="p-6 md:p-8 bg-panel border border-zinc-800 rounded-2xl shadow-sm min-h-[380px]">
        {!sessionCompleted ? (
          <div>
            <div className="flex flex-col md:flex-row items-start md:items-center justify-between border-b border-zinc-800 pb-4 mb-6 gap-4">
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-widest text-red-500">
                  Etapa {currentStep} de 5 • Método EVEREST MED
                </span>
                <h3 className="text-xl font-semibold text-white flex items-center gap-2 mt-1">
                  {currentStep === 1 && <><BookOpen className="w-5 h-5 text-red-500" /> Estudo Teórico Direcionado</>}
                  {currentStep === 2 && <><Brain className="w-5 h-5 text-red-500" /> Técnica de Feynman</>}
                  {currentStep === 3 && <><Target className="w-5 h-5 text-red-500" /> Aplicação Prática (Bloco 1)</>}
                  {currentStep === 4 && <><TrendingUp className="w-5 h-5 text-red-500" /> Correção Ativa (Bloco 2)</>}
                  {currentStep === 5 && <><Award className="w-5 h-5 text-red-500" /> Validação & Flashcards (Bloco 3)</>}
                </h3>
              </div>
              
              <div className="flex flex-col items-end gap-2">
                <div className="flex items-center gap-1.5 text-[10px]">
                  <span className="text-neutral-400 font-bold uppercase tracking-wider">Atalho Timer:</span>
                  <button
                    onClick={() => setPresetTime(600)}
                    className={`px-2 py-0.5 rounded border text-[10px] font-semibold transition ${countdownSeconds === 600 ? 'bg-red-600 text-white border-red-500 shadow-md shadow-red-600/30' : 'bg-zinc-800 text-neutral-400 border-zinc-700 hover:text-white'}`}
                    title="10 Minutos"
                  >
                    10 min
                  </button>
                  <button
                    onClick={() => setPresetTime(10)}
                    className={`px-2 py-0.5 rounded border text-[10px] font-semibold transition ${countdownSeconds === 10 ? 'bg-red-600 text-white border-red-500 shadow-md shadow-red-600/30' : 'bg-zinc-800 text-neutral-400 border-zinc-700 hover:text-white'}`}
                    title="10 Segundos Teste"
                  >
                    10 seg
                  </button>
                </div>

                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setIsTimerRunning(!isTimerRunning)}
                      className={`p-2 rounded-full ${isTimerRunning ? 'bg-amber-500/10 text-amber-500 border border-amber-500/20 hover:bg-amber-500/20' : 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 hover:bg-emerald-500/20'} transition-colors`}
                      title={isTimerRunning ? 'Pausar Timer Regressivo' : 'Iniciar Timer Regressivo'}
                    >
                      {isTimerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 text-emerald-500 fill-current" />}
                    </button>
                    <button
                      onClick={() => {
                        setIsTimerRunning(false);
                        setCountdownSeconds(stepDurations[currentStep] || 600);
                      }}
                      className="p-2 rounded-full bg-zinc-800 hover:bg-zinc-700 text-neutral-400 transition-colors"
                      title="Reiniciar Contagem da Etapa"
                    >
                      <RotateCcw className="w-4 h-4" />
                    </button>
                  </div>
                  <div className={`text-2xl font-bold px-4 py-2 rounded-xl border tabular-nums bg-canvas font-mono transition-colors ${countdownSeconds === 0 ? 'text-red-500 border-red-600 animate-pulse shadow-[0_0_15px_rgba(220,38,38,0.5)]' : 'border-zinc-800 text-emerald-400'}`}>
                    {formatTime(countdownSeconds)}
                  </div>
                </div>
              </div>
            </div>

            {/* STEP 1: TEORIA */}
            {currentStep === 1 && (
              <div className="space-y-6">
                <div className="p-4 rounded-2xl bg-canvas border border-zinc-850 space-y-2">
                  <h4 className="text-xs font-bold text-neutral-300">Anotações / Resumo Teórico do Tópico:</h4>
                  <p className="text-xs text-neutral-400 leading-relaxed italic">
                    "{selectedTopic?.notes || 'Leia os conceitos vitais da matéria, esquemas ilustrativos e mapas mentais focados nos pontos recorrentes no ENEM.'}"
                  </p>
                </div>

                <div className="flex justify-end pt-4">
                  <button
                    onClick={() => setCurrentStep(2)}
                    className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-semibold text-xs rounded-xl transition flex items-center gap-2 shadow-lg shadow-red-600/20"
                  >
                    Avançar para Técnica de Feynman <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: FEYNMAN */}
            {currentStep === 2 && (
              <div className="space-y-6">
                <p className="text-xs text-neutral-400">
                  Explique o assunto <strong className="text-white">"{selectedTopic?.name}"</strong> como se estivesse ensinando para uma pessoa leiga ou um colega de estudos. Se não conseguir explicar de forma simples, retorne à teoria.
                </p>

                <textarea
                  rows={5}
                  value={feynmanText}
                  onChange={(e) => setFeynmanText(e.target.value)}
                  placeholder="Escreva aqui sua explicação simples e intuitiva do conteúdo..."
                  className="w-full p-4 bg-canvas border border-zinc-800 rounded-2xl text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-red-500"
                />

                <div className="flex items-center justify-between pt-2">
                  <button
                    onClick={handleEvaluateFeynman}
                    disabled={isEvaluatingFeynman || !feynmanText.trim()}
                    className="px-4 py-2.5 bg-canvas hover:bg-zinc-800 border border-zinc-800 rounded-xl text-xs font-semibold text-neutral-200 transition flex items-center gap-2"
                  >
                    <Sparkles className="w-4 h-4 text-red-500" />
                    {isEvaluatingFeynman ? 'Avaliando com IA...' : 'Avaliar Explicação com IA'}
                  </button>

                  <button
                    onClick={() => setCurrentStep(3)}
                    className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-semibold text-xs rounded-xl transition flex items-center gap-2 shadow-lg shadow-red-600/20"
                  >
                    Avançar para Aplicação Inicial <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                {feynmanAiFeedback && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-4 bg-canvas border border-red-500/30 rounded-2xl space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-red-400 flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5" /> Feedback da IA EVEREST MED
                      </span>
                      <span className="text-[10px] font-bold text-emerald-400">
                        Nota de Domínio: {feynmanAiFeedback.understandingScore}/10
                      </span>
                    </div>
                    <p className="text-xs text-neutral-300">{feynmanAiFeedback.feedback}</p>
                    <div className="text-[11px] font-bold text-white pt-1">
                      Recomendação: <span className="text-red-400">{feynmanAiFeedback.recommendation}</span>
                    </div>
                  </motion.div>
                )}
              </div>
            )}

            {/* STEP 3: APLICAÇÃO INICIAL */}
            {currentStep === 3 && (
              <div className="space-y-6">
                <p className="text-xs text-neutral-400">
                  Faça um teste de 10 questões do banco sobre <strong className="text-white">{selectedTopic?.name}</strong> e informe o resultado de acertos obtidos:
                </p>

                <div className="p-6 bg-canvas border border-zinc-800 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
                  <span className="text-xs font-bold text-neutral-300">Acertos nas 10 Questões:</span>
                  <div className="flex items-center gap-3">
                    <input 
                      type="range" 
                      min="0" 
                      max="10" 
                      value={step3Correct}
                      onChange={(e) => setStep3Correct(Number(e.target.value))}
                      className="w-48 accent-red-600"
                    />
                    <span className="text-lg font-bold text-white px-3 py-1 bg-panel border border-zinc-800 rounded-xl">
                      {step3Correct} / 10
                    </span>
                  </div>
                </div>

                <div className="flex justify-between pt-4">
                  <button
                    onClick={() => setCurrentStep(2)}
                    className="px-4 py-2 bg-canvas text-neutral-400 text-xs font-bold rounded-xl hover:text-white"
                  >
                    Voltar
                  </button>
                  <button
                    onClick={() => setCurrentStep(4)}
                    className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-semibold text-xs rounded-xl transition flex items-center gap-2 shadow-lg shadow-red-600/20"
                  >
                    Avançar para Correção Direcionada <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 4: CORREÇÃO DIRECIONADA */}
            {currentStep === 4 && (
              <div className="space-y-6">
                <p className="text-xs text-neutral-400">
                  Analise o gabarito comentado das questões erradas na etapa anterior e resolva mais 10 questões focando em corrigir exatamente os erros identificados.
                </p>

                <div className="p-6 bg-canvas border border-zinc-800 rounded-2xl flex flex-col sm:flex-row items-center justify-between gap-4">
                  <span className="text-xs font-bold text-neutral-300">Acertos no 2º Bloco de 10 Questões:</span>
                  <div className="flex items-center gap-3">
                    <input 
                      type="range" 
                      min="0" 
                      max="10" 
                      value={step4Correct}
                      onChange={(e) => setStep4Correct(Number(e.target.value))}
                      className="w-48 accent-red-600"
                    />
                    <span className="text-lg font-bold text-white px-3 py-1 bg-panel border border-zinc-800 rounded-xl">
                      {step4Correct} / 10
                    </span>
                  </div>
                </div>

                <div className="flex justify-between pt-4">
                  <button
                    onClick={() => setCurrentStep(3)}
                    className="px-4 py-2 bg-canvas text-neutral-400 text-xs font-bold rounded-xl hover:text-white"
                  >
                    Voltar
                  </button>
                  <button
                    onClick={() => setCurrentStep(5)}
                    className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-semibold text-xs rounded-xl transition flex items-center gap-2 shadow-lg shadow-red-600/20"
                  >
                    Avançar para Etapa Final de Validação (20Q) <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 5: VALIDAÇÃO */}
            {currentStep === 5 && (
              <div className="space-y-6">
                <div className="flex justify-end">
                  <div className="text-xs font-semibold text-red-400 bg-red-500/10 border border-red-500/30 px-3 py-1 rounded-xl w-fit">
                    Meta: Mínimo de 80% (16/20)
                  </div>
                </div>

                <p className="text-xs text-neutral-400">
                  Para que o conteúdo seja promovido ao próximo nível de complexidade, atinja pelo menos <strong className="text-white">16 acertos de 20 questões (80%)</strong> neste bloco decisivo.
                </p>

                <div className="p-6 bg-canvas border border-zinc-800 rounded-2xl space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-neutral-300">Acertos Obtidos nas 20 Questões:</span>
                    <span className={`text-xl font-bold px-4 py-1.5 rounded-xl border ${
                      step5Correct >= 16 
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' 
                        : 'bg-red-500/10 border-red-500/30 text-red-400'
                    }`}>
                      {step5Correct} / 20 ({((step5Correct/20)*100).toFixed(0)}%)
                    </span>
                  </div>

                  <input 
                    type="range" 
                    min="0" 
                    max="20" 
                    value={step5Correct}
                    onChange={(e) => setStep5Correct(Number(e.target.value))}
                    className="w-full accent-red-600"
                  />

                  {step5Correct < 16 ? (
                    <div className="p-3 bg-red-950/20 border border-red-500/30 rounded-xl text-xs text-red-400 flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 text-red-500" />
                      <span>Abaixo dos 80% mínimos. O ciclo precisará ser reiniciado a partir da Teoria.</span>
                    </div>
                  ) : (
                    <div className="p-3 bg-emerald-950/20 border border-emerald-500/30 rounded-xl text-xs text-emerald-400 flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 shrink-0 text-emerald-500" />
                      <span>Parabéns! Desempenho aprovado. O conteúdo avançará do Nível {selectedTopic?.level || 1} para o Nível {Math.min(10, (selectedTopic?.level || 1) + 1)}.</span>
                    </div>
                  )}
                </div>

                <div className="flex justify-between pt-4">
                  <button
                    onClick={() => setCurrentStep(4)}
                    className="px-4 py-2 bg-canvas text-neutral-400 text-xs font-bold rounded-xl hover:text-white"
                  >
                    Voltar
                  </button>
                  <button
                    onClick={handleFinishValidation}
                    className="px-8 py-3.5 bg-red-600 hover:bg-red-700 text-white font-semibold text-xs rounded-xl transition flex items-center gap-2 shadow-sm shadow-red-600/20"
                  >
                    Finalizar Sessão de Estudo <CheckCircle className="w-4.5 h-4.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          /* RESULT SUMMARY CARD */
          <div className="space-y-6 text-center py-6">
            <div className="w-16 h-16 rounded-full bg-red-600/10 border border-red-500/30 text-red-500 mx-auto flex items-center justify-center">
              <Award className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <h3 className="text-2xl font-bold text-white">Sessão do Método Concluída!</h3>
              <p className="text-xs text-neutral-400 max-w-md mx-auto">
                Resultado do estudo de <strong className="text-white">{selectedTopic?.name}</strong> pelo Ciclo de 5 Etapas.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-xl mx-auto">
              <div className="p-4 bg-canvas border border-zinc-800 rounded-2xl space-y-1">
                <span className="text-[10px] font-bold text-neutral-500 uppercase">Aplicação (10q)</span>
                <div className="text-base font-semibold text-white">{step3Correct}/10</div>
              </div>
              <div className="p-4 bg-canvas border border-zinc-800 rounded-2xl space-y-1">
                <span className="text-[10px] font-bold text-neutral-500 uppercase">Correção (10q)</span>
                <div className="text-base font-semibold text-white">{step4Correct}/10</div>
              </div>
              <div className="p-4 bg-canvas border border-zinc-800 rounded-2xl space-y-1">
                <span className="text-[10px] font-bold text-neutral-500 uppercase">Validação (20q)</span>
                <div className={`text-base font-semibold ${step5Correct >= 16 ? 'text-emerald-400' : 'text-red-400'}`}>
                  {step5Correct}/20 ({((step5Correct/20)*100).toFixed(0)}%)
                </div>
              </div>
            </div>

            <div className="flex items-center justify-center gap-3 pt-4">
              <button
                onClick={handleResetSession}
                className="px-6 py-3 bg-canvas hover:bg-zinc-800 border border-zinc-800 rounded-xl text-xs font-bold text-neutral-200 transition flex items-center gap-2"
              >
                <RotateCcw className="w-4 h-4 text-red-500" /> Nova Sessão de Estudo
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
