import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  AlertTriangle, 
  CheckCircle, 
  Plus, 
  Trash2, 
  Filter, 
  Search, 
  Target, 
  PieChart, 
  ChevronRight, 
  RefreshCw,
  HelpCircle,
  BrainCircuit,
  FileSpreadsheet
} from 'lucide-react';
import { ErrorEntry, ErrorCategory, StudyArea, StudyTopic } from '../types';

interface ErrorBankViewProps {
  errors: ErrorEntry[];
  topics: StudyTopic[];
  onAddError: (error: ErrorEntry) => void;
  onToggleResolveError: (id: string) => void;
  onDeleteError: (id: string) => void;
}

export const ErrorBankView: React.FC<ErrorBankViewProps> = ({
  errors,
  topics,
  onAddError,
  onToggleResolveError,
  onDeleteError
}) => {
  const [selectedCategory, setSelectedCategory] = useState<ErrorCategory | 'Todas'>('Todas');
  const [selectedArea, setSelectedArea] = useState<StudyArea | 'Todas'>('Todas');
  const [selectedLevel, setSelectedLevel] = useState<string>('Todos');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showAddModal, setShowAddModal] = useState<boolean>(false);

  // New Error Form State
  const [newTopicName, setNewTopicName] = useState<string>('');
  const [newArea, setNewArea] = useState<StudyArea>('Ciências da Natureza');
  const [newCategory, setNewCategory] = useState<ErrorCategory>('Erro Conceitual');
  const [newQuestionContext, setNewQuestionContext] = useState<string>('');
  const [newCauseAnalysis, setNewCauseAnalysis] = useState<string>('');
  const [newCorrectionAction, setNewCorrectionAction] = useState<string>('');

  const categoriesList: ErrorCategory[] = [
    'Erro Conceitual',
    'Erro de Interpretação',
    'Erro de Atenção',
    'Erro de Cálculo',
    'Erro Estratégico'
  ];

  // Category counts
  const categoryCounts = categoriesList.reduce((acc, cat) => {
    acc[cat] = errors.filter(e => e.category === cat).length;
    return acc;
  }, {} as Record<ErrorCategory, number>);

  const totalErrors = errors.length;
  const resolvedCount = errors.filter(e => e.resolved).length;
  const pendingCount = totalErrors - resolvedCount;

  // Identify main bottleneck category
  const mainBottleneck = categoriesList.reduce((max, cat) => {
    return (categoryCounts[cat] > (categoryCounts[max] || 0)) ? cat : max;
  }, categoriesList[0]);

  const filteredErrors = errors.filter(e => {
    const matchesCat = selectedCategory === 'Todas' || e.category === selectedCategory;
    const matchesArea = selectedArea === 'Todas' || e.area === selectedArea;
    
    // Match topic level if available
    const matchedTopic = topics.find(t => t.name.toLowerCase() === e.topicName.toLowerCase());
    const level = matchedTopic ? matchedTopic.level || 1 : 1;
    const matchesLevel = selectedLevel === 'Todos' || String(level) === selectedLevel;

    const matchesSearch = searchQuery === '' || 
      e.topicName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.causeAnalysis.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCat && matchesArea && matchesLevel && matchesSearch;
  });

  const handleCreateError = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopicName.trim() || !newCauseAnalysis.trim()) return;

    const newEntry: ErrorEntry = {
      id: `err-${Date.now()}`,
      topicName: newTopicName,
      area: newArea,
      category: newCategory,
      questionContext: newQuestionContext,
      causeAnalysis: newCauseAnalysis,
      correctionAction: newCorrectionAction,
      date: new Date().toISOString().split('T')[0],
      resolved: false
    };

    onAddError(newEntry);
    setShowAddModal(false);

    // Reset Form
    setNewTopicName('');
    setNewQuestionContext('');
    setNewCauseAnalysis('');
    setNewCorrectionAction('');
  };

  return (
    <div className="space-y-8 bg-[#09090b]">
      {/* Header Banner */}
      <div className="screen-intro p-6 md:p-8 bg-gradient-to-r from-zinc-900 via-zinc-950 to-zinc-900 border border-zinc-800 rounded-2xl shadow-sm relative overflow-hidden flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-red-600/20 text-red-400 border border-red-500/30 text-[10px] font-semibold uppercase tracking-widest flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5 text-red-500" /> Diagnóstico da Causa Raiz
            </span>
            <span className="text-xs text-neutral-400 font-bold">Método EVEREST MED</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
            Vamos entender seus erros
          </h1>
          <p className="text-xs md:text-sm text-neutral-400 leading-relaxed">
            Anote o que você errou e o que causou a dúvida. Isso ajuda a saber o que revisar depois.
          </p>
        </div>

        <motion.button
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          onClick={() => setShowAddModal(true)}
          className="px-5 py-3 bg-red-600 hover:bg-red-700 text-white font-semibold text-xs rounded-2xl transition flex items-center gap-2 shadow-lg shadow-red-600/20 whitespace-nowrap"
        >
          <Plus className="w-4 h-4" /> Registrar erro
        </motion.button>
      </div>

      {/* Analytics Category Grid Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {categoriesList.map((cat) => {
          const count = categoryCounts[cat] || 0;
          const isMain = cat === mainBottleneck && count > 0;

          return (
            <div 
              key={cat} 
              onClick={() => setSelectedCategory(selectedCategory === cat ? 'Todas' : cat)}
              className={`p-4 rounded-2xl border transition cursor-pointer relative overflow-hidden ${
                selectedCategory === cat
                  ? 'bg-panel border-red-500 ring-2 ring-red-500/20 text-white'
                  : 'bg-canvas border-zinc-800/80 text-neutral-400 hover:border-zinc-700'
              }`}
            >
              {isMain && (
                <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded text-[8px] font-bold bg-red-500 text-white uppercase tracking-wider">
                  Gargalo Principal
                </span>
              )}
              <div className="text-[10px] font-semibold uppercase tracking-widest text-neutral-500">{cat}</div>
              <div className="text-xl font-bold text-white mt-1">{count} <span className="text-xs font-normal text-neutral-500">erros</span></div>
            </div>
          );
        })}
      </div>

      {/* Main Filter & Search Controls */}
      <div className="p-4 bg-canvas border border-zinc-800 rounded-2xl flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 w-full md:w-auto">
          <Search className="w-4 h-4 text-neutral-500" />
          <input 
            type="text" 
            placeholder="Buscar por tópico ou causa do erro..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-transparent text-xs text-white placeholder-neutral-500 focus:outline-none w-full md:w-64"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
          <select
            value={selectedArea}
            onChange={(e) => setSelectedArea(e.target.value as any)}
            className="px-3 py-1.5 bg-panel border border-zinc-800 rounded-xl text-xs text-neutral-300 font-medium focus:outline-none focus:border-red-500"
          >
            <option value="Todas">Todas as Áreas</option>
            <option value="Linguagens">Linguagens</option>
            <option value="Matemática">Matemática</option>
            <option value="Ciências Humanas">Ciências Humanas</option>
            <option value="Ciências da Natureza">Ciências da Natureza</option>
            <option value="Inglês">Inglês</option>
            <option value="Redação">Redação</option>
            <option value="Macetes & Estratégia">Macetes & Estratégia</option>
          </select>

          <select
            value={selectedLevel}
            onChange={(e) => setSelectedLevel(e.target.value)}
            className="px-3 py-1.5 bg-panel border border-zinc-800 rounded-xl text-xs text-neutral-300 font-medium focus:outline-none focus:border-red-500"
          >
            <option value="Todos">Todos os Níveis</option>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(lvl => (
              <option key={lvl} value={String(lvl)}>Nível {lvl}</option>
            ))}
          </select>

          <span className="text-xs text-neutral-500 font-bold px-2">
            Pendente: <strong className="text-amber-400">{pendingCount}</strong> | Corrigido: <strong className="text-emerald-400">{resolvedCount}</strong>
          </span>
        </div>
      </div>

      {/* Error Cards List */}
      <div className="space-y-3">
        {filteredErrors.length === 0 ? (
          <div className="p-12 text-center bg-canvas border border-zinc-800/80 rounded-2xl space-y-3">
            <CheckCircle className="w-10 h-10 text-emerald-500/40 mx-auto" />
            <h3 className="text-sm font-bold text-neutral-300">Nenhum erro registrado neste filtro</h3>
            <p className="text-xs text-neutral-500">Cadastre suas falhas em questões para monitorar o aprendizado e sanar os gargalos do edital.</p>
          </div>
        ) : (
          filteredErrors.map((err) => (
            <motion.div
              key={err.id}
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-5 rounded-2xl border transition-all space-y-3 ${
                err.resolved 
                  ? 'bg-canvas/60 border-zinc-800/60 opacity-75' 
                  : 'bg-panel/80 border-zinc-800 hover:border-zinc-700'
              }`}
            >
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-zinc-800/60 pb-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-1 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 font-semibold text-[10px]">
                    {err.category}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-zinc-800 text-neutral-400 text-[10px] font-bold">
                    {err.area}
                  </span>
                  <h4 className="text-sm font-semibold text-white">{err.topicName}</h4>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onToggleResolveError(err.id)}
                    className={`px-3 py-1 rounded-xl text-xs font-bold transition flex items-center gap-1.5 ${
                      err.resolved
                        ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400'
                        : 'bg-amber-500/10 border border-amber-500/30 text-amber-400 hover:bg-amber-500/20'
                    }`}
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                    {err.resolved ? 'Causa Resolvida' : 'Marcar como Resolvido'}
                  </button>

                  <button
                    onClick={() => onDeleteError(err.id)}
                    className="p-1.5 text-neutral-500 hover:text-red-400 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="p-3 bg-canvas/80 border border-zinc-850 rounded-xl space-y-1">
                  <span className="text-[10px] font-bold text-red-400 uppercase tracking-wider">Causa Raiz do Erro:</span>
                  <p className="text-neutral-300 leading-relaxed">{err.causeAnalysis}</p>
                </div>

                <div className="p-3 bg-canvas/80 border border-zinc-850 rounded-xl space-y-1">
                  <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider">Ação Corretiva para não Errar Mais:</span>
                  <p className="text-neutral-300 leading-relaxed">{err.correctionAction}</p>
                </div>
              </div>
            </motion.div>
          ))
        )}
      </div>

      {/* CREATE ERROR MODAL */}
      <AnimatePresence>
        {showAddModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="w-full max-w-lg bg-panel border border-zinc-800 rounded-2xl p-6 shadow-sm space-y-5"
            >
              <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-red-500" /> Cadastrar Erro para Diagnóstico
                </h3>
                <button 
                  onClick={() => setShowAddModal(false)}
                  className="text-neutral-400 hover:text-white font-bold text-xs"
                >
                  Fechar
                </button>
              </div>

              <form onSubmit={handleCreateError} className="space-y-4">
                <div>
                  <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider">Nome do Conteúdo / Questão</label>
                  <input 
                    type="text" 
                    required
                    placeholder="Ex: Estequiometria - Rendimento de Reação"
                    value={newTopicName}
                    onChange={(e) => setNewTopicName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-canvas border border-zinc-800 rounded-xl text-xs text-white focus:outline-none focus:border-red-500 mt-1"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider">Área</label>
                    <select
                      value={newArea}
                      onChange={(e) => setNewArea(e.target.value as StudyArea)}
                      className="w-full px-3 py-2 bg-canvas border border-zinc-800 rounded-xl text-xs text-white focus:outline-none focus:border-red-500 mt-1"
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
                    <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider">Categoria do Erro</label>
                    <select
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value as ErrorCategory)}
                      className="w-full px-3 py-2 bg-canvas border border-zinc-800 rounded-xl text-xs text-white focus:outline-none focus:border-red-500 mt-1"
                    >
                      {categoriesList.map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider">Análise da Causa Raiz</label>
                  <textarea 
                    rows={2}
                    required
                    placeholder="O que exatamente fez você errar? (Ex: Apliquei a porcentagem antes de balancear a equação)"
                    value={newCauseAnalysis}
                    onChange={(e) => setNewCauseAnalysis(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-canvas border border-zinc-800 rounded-xl text-xs text-white focus:outline-none focus:border-red-500 mt-1"
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider">Ação Corretiva para a Próxima Vez</label>
                  <textarea 
                    rows={2}
                    required
                    placeholder="Como garantir que esse erro não se repita? (Ex: Escrever 'BALANCEAR EQUAÇÃO' em destaque no rascunho)"
                    value={newCorrectionAction}
                    onChange={(e) => setNewCorrectionAction(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-canvas border border-zinc-800 rounded-xl text-xs text-white focus:outline-none focus:border-red-500 mt-1"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2 bg-canvas text-neutral-400 text-xs font-bold rounded-xl"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold rounded-xl transition shadow-lg shadow-red-600/20"
                  >
                    Salvar no Banco de Erros
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};
