import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  ChevronDown,
  ChevronUp,
  BookOpen,
  Brain,
  Sparkles,
  CheckCircle,
  Clock,
  AlertTriangle,
  Plus,
  Trash2,
  Edit2,
  Save,
  ArrowRight,
} from "lucide-react";
import {
  StudyTopic,
  StudyArea,
  SubjectStatus,
  COMPLEXITY_LEVELS,
} from "../types";

type SubjectTrackerProps = {
  topics: StudyTopic[];
  onUpdateTopic: (topic: StudyTopic) => void;
  onAddTopic: (topic: Omit<StudyTopic, "id">) => void;
  onDeleteTopic: (id: string) => void;
};

const statusConfig: Record<
  SubjectStatus,
  { label: string; bg: string; text: string; border: string }
> = {
  Pendente: {
    label: "Não Iniciado",
    bg: "bg-zinc-800/80",
    text: "text-neutral-400",
    border: "border-zinc-700",
  },
  Estudando: {
    label: "Em Estudo",
    bg: "bg-amber-500/10",
    text: "text-amber-500",
    border: "border-amber-500/20",
  },
  Revisado: {
    label: "Revisado (Ativo)",
    bg: "bg-blue-500/10",
    text: "text-blue-400",
    border: "border-blue-500/20",
  },
  Dominado: {
    label: "Dominado (100%)",
    bg: "bg-red-500/10",
    text: "text-red-500",
    border: "border-red-500/20",
  },
};

export function SubjectTracker({
  topics,
  onUpdateTopic,
  onAddTopic,
  onDeleteTopic,
}: SubjectTrackerProps) {
  const [selectedArea, setSelectedArea] = useState<StudyArea | "Todos">(
    "Todos",
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<SubjectStatus | "Todos">(
    "Todos",
  );
  const [levelFilter, setLevelFilter] = useState<number | "Todos">("Todos");
  const [detailsError, setDetailsError] = useState("");
  const [expandedTopicId, setExpandedTopicId] = useState<string | null>(null);

  // Add Topic Dialog/Form State
  const [showAddForm, setShowAddForm] = useState(false);
  const [newTopicName, setNewTopicName] = useState("");
  const [newTopicSubject, setNewTopicSubject] = useState("");
  const [newTopicArea, setNewTopicArea] = useState<StudyArea>(
    "Geral",
  );
  const [newTopicIncidence, setNewTopicIncidence] = useState<
    "Alta" | "Média" | "Baixa"
  >("Média");
  const [newTopicNotes, setNewTopicNotes] = useState("");
  const [newTopicLevel, setNewTopicLevel] = useState<number>(1);

  // Local inline edit state for notes/questions
  const [editingNotes, setEditingNotes] = useState<string>("");
  const [editingQuestionsSolved, setEditingQuestionsSolved] =
    useState<number>(0);
  const [editingQuestionsCorrect, setEditingQuestionsCorrect] =
    useState<number>(0);

  const areas: (StudyArea | "Todos")[] = [
    "Todos",
    "Geral",
    "Linguagens",
    "Matemática",
    "Ciências Humanas",
    "Ciências da Natureza",
    "Inglês",
    "Redação",
    "Macetes & Estratégia",
  ];

  // Filter topics
  const filteredTopics = useMemo(() => {
    return topics.filter((t) => {
      const matchArea = selectedArea === "Todos" || t.area === selectedArea;
      const matchStatus = statusFilter === "Todos" || t.status === statusFilter;
      const matchLevel = levelFilter === "Todos" || t.level === levelFilter;
      const q = searchQuery.toLowerCase();
      const matchName = t.name ? t.name.toLowerCase().includes(q) : false;
      const matchSubject = t.subjectName
        ? t.subjectName.toLowerCase().includes(q)
        : false;
      const matchAreaName = t.area ? t.area.toLowerCase().includes(q) : false;
      const matchSearch = matchName || matchSubject || matchAreaName;
      return matchArea && matchStatus && matchLevel && matchSearch;
    });
  }, [topics, selectedArea, statusFilter, levelFilter, searchQuery]);

  // Group filtered topics by Subject Name (e.g. Biologia, Química)
  const groupedTopics = useMemo(() => {
    const groups: Record<string, StudyTopic[]> = {};
    filteredTopics.forEach((t) => {
      const sub = t.subjectName;
      if (!groups[sub]) {
        groups[sub] = [];
      }
      groups[sub].push(t);
    });
    return groups;
  }, [filteredTopics]);

  const handleExpandTopic = (topic: StudyTopic) => {
    if (expandedTopicId === topic.id) {
      setExpandedTopicId(null);
    } else {
      setExpandedTopicId(topic.id);
      setEditingNotes(topic.notes || "");
      setEditingQuestionsSolved(topic.questionsSolved || 0);
      setEditingQuestionsCorrect(topic.questionsCorrect || 0);
    }
  };

  const handleSaveTopicDetails = (topic: StudyTopic) => {
    if (
      !Number.isInteger(editingQuestionsSolved) ||
      !Number.isInteger(editingQuestionsCorrect) ||
      editingQuestionsSolved < 0 ||
      editingQuestionsCorrect < 0 ||
      editingQuestionsCorrect > editingQuestionsSolved
    ) {
      setDetailsError(
        "Os acertos devem ficar entre zero e o total de questões resolvidas.",
      );
      return;
    }
    setDetailsError("");
    onUpdateTopic({
      ...topic,
      notes: editingNotes,
      questionsSolved: Number(editingQuestionsSolved),
      questionsCorrect: Number(editingQuestionsCorrect),
    });
    setExpandedTopicId(null);
  };

  const handleStatusChange = (topic: StudyTopic, newStatus: SubjectStatus) => {
    onUpdateTopic({
      ...topic,
      status: newStatus,
    });
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTopicName || !newTopicSubject) return;

    onAddTopic({
      name: newTopicName,
      subjectName: newTopicSubject,
      area: newTopicArea,
      incidence: newTopicIncidence,
      level: 1,
      status: "Pendente",
      notes: newTopicNotes,
      questionsSolved: 0,
      questionsCorrect: 0,
    });

    // Reset Form
    setNewTopicName("");
    setNewTopicSubject("");
    setNewTopicNotes("");
    setShowAddForm(false);
  };

  const getIncidenceBadgeColor = (incidence: "Alta" | "Média" | "Baixa") => {
    if (incidence === "Alta")
      return "bg-red-500/10 text-red-500 border-red-500/20";
    if (incidence === "Média")
      return "bg-orange-500/10 text-orange-400 border-orange-500/20";
    return "bg-zinc-800 text-neutral-400 border-zinc-700";
  };

  return (
    <div className="space-y-6 text-neutral-100">
      {/* Header and Add button */}
      <div className="screen-intro flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-red-500" /> Matérias e conteúdos
          </h1>
          <p className="text-xs text-neutral-400 mt-1">
            Veja os assuntos de cada matéria e escolha o que estudar agora.
          </p>
        </div>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="px-4 py-2 bg-red-600 hover:bg-red-700 active:scale-95 text-white rounded-lg text-xs font-bold transition flex items-center justify-center gap-2 shadow-lg shadow-red-600/10"
        >
          <Plus className="w-4 h-4" /> Novo conteúdo
        </button>
      </div>

      <section className="content-summary" aria-label="Resumo dos conteúdos">
        <div>
          <span>Conteúdos no plano</span>
          <strong>
            {topics.length}
            <small>assuntos</small>
          </strong>
        </div>
        <div>
          <span>Em estudo</span>
          <strong>
            {topics.filter((t) => t.status === "Estudando").length}
            <small>em estudo</small>
          </strong>
        </div>
        <div>
          <span>Conteúdos dominados</span>
          <strong>
            {topics.filter((t) => t.status === "Dominado").length}
            <small>dominados</small>
          </strong>
        </div>
      </section>
      {/* Add Topic Collapsible Form */}
      <AnimatePresence>
        {showAddForm && (
          <motion.form
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            onSubmit={handleAddSubmit}
            className="p-6 rounded-xl bg-panel border border-zinc-800 space-y-4 overflow-hidden"
          >
            <h3 className="font-bold text-white text-sm">
              Adicionar Novo Tópico de Estudo
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="space-y-1.5">
                <label
                  className="text-[11px] font-bold text-neutral-400 uppercase"
                  htmlFor="subject-field-1"
                >
                  Nome do Tema
                </label>
                <input
                  id="subject-field-1"
                  type="text"
                  required
                  placeholder="Ex: Ciclo de Krebs, Estequiometria"
                  value={newTopicName}
                  onChange={(e) => setNewTopicName(e.target.value)}
                  className="w-full px-3 py-2 bg-canvas border border-zinc-800 rounded-lg text-xs text-white focus:outline-none focus:border-red-500"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  className="text-[11px] font-bold text-neutral-400 uppercase"
                  htmlFor="subject-field-2"
                >
                  Disciplina/Matéria
                </label>
                <input
                  id="subject-field-2"
                  type="text"
                  required
                  placeholder="Ex: Biologia, Matemática"
                  value={newTopicSubject}
                  onChange={(e) => setNewTopicSubject(e.target.value)}
                  className="w-full px-3 py-2 bg-canvas border border-zinc-800 rounded-lg text-xs text-white focus:outline-none focus:border-red-500"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  className="text-[11px] font-bold text-neutral-400 uppercase"
                  htmlFor="subject-field-3"
                >
                  Área
                </label>
                <select
                  id="subject-field-3"
                  value={newTopicArea}
                  onChange={(e) => setNewTopicArea(e.target.value as StudyArea)}
                  className="w-full px-3 py-2 bg-canvas border border-zinc-800 rounded-lg text-xs text-white focus:outline-none focus:border-red-500"
                >
                  <option value="Geral">Geral</option>
                  <option value="Linguagens">Linguagens</option>
                  <option value="Matemática">Matemática</option>
                  <option value="Ciências Humanas">Ciências Humanas</option>
                  <option value="Ciências da Natureza">
                    Ciências da Natureza
                  </option>
                  <option value="Inglês">Inglês</option>
                  <option value="Redação">Redação</option>
                  <option value="Macetes & Estratégia">
                    Macetes & Estratégia
                  </option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  className="text-[11px] font-bold text-neutral-400 uppercase"
                  htmlFor="subject-field-4"
                >
                  Prioridade
                </label>
                <select
                  id="subject-field-4"
                  value={newTopicIncidence}
                  onChange={(e) =>
                    setNewTopicIncidence(
                      e.target.value as "Alta" | "Média" | "Baixa",
                    )
                  }
                  className="w-full px-3 py-2 bg-canvas border border-zinc-800 rounded-lg text-xs text-white focus:outline-none focus:border-red-500"
                >
                  <option value="Alta">Alta Incidência</option>
                  <option value="Média">Média Incidência</option>
                  <option value="Baixa">Baixa Incidência</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                className="text-[11px] font-bold text-neutral-400 uppercase"
                htmlFor="subject-field-5"
              >
                Notas Rápidas / Metas de Estudo
              </label>
              <textarea
                id="subject-field-5"
                placeholder="Foco em responder 20 questões e estruturar um mapa mental das fórmulas fundamentais."
                value={newTopicNotes}
                onChange={(e) => setNewTopicNotes(e.target.value)}
                rows={2}
                className="w-full px-3 py-2 bg-canvas border border-zinc-800 rounded-lg text-xs text-white focus:outline-none focus:border-red-500 resize-none"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-3 py-1.5 text-xs text-neutral-400 hover:text-white"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 rounded-lg bg-red-600 hover:bg-red-700 text-xs font-bold text-white transition"
              >
                Salvar Tópico
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Area selection bar */}
      <div className="flex gap-2 border-b border-zinc-800/80 overflow-x-auto pb-px no-scrollbar">
        {areas.map((area) => (
          <button
            key={area}
            onClick={() => setSelectedArea(area)}
            className={`px-3.5 py-2.5 text-xs font-bold transition-all border-b-2 whitespace-nowrap ${
              selectedArea === area
                ? "border-red-600 text-red-500"
                : "border-transparent text-zinc-400 hover:text-zinc-200 hover:border-zinc-700"
            }`}
          >
            {area}
          </button>
        ))}
      </div>

      {/* Filters (Search and Status) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-neutral-500" />
          <input
            type="text"
            aria-label="Buscar conteúdos"
            placeholder="Pesquisar tópico ou matéria..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-panel border border-zinc-800 rounded-lg text-xs text-white placeholder-neutral-500 focus:outline-none focus:border-red-500/50"
          />
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider whitespace-nowrap">
            Status:
          </span>
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as SubjectStatus | "Todos")
            }
            className="flex-1 px-3 py-2 bg-panel border border-zinc-800 rounded-lg text-xs text-white focus:outline-none focus:border-red-500/50"
          >
            <option value="Todos">Todos os Status</option>
            <option value="Pendente">Não Iniciado</option>
            <option value="Estudando">Em Estudo</option>
            <option value="Revisado">Revisado (Ativo)</option>
            <option value="Dominado">Dominado (100%)</option>
          </select>
        </div>

        {/* Level Filter */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-bold text-neutral-400 uppercase tracking-wider whitespace-nowrap">
            Nível:
          </span>
          <select
            value={levelFilter}
            onChange={(e) =>
              setLevelFilter(
                e.target.value === "Todos" ? "Todos" : Number(e.target.value),
              )
            }
            className="flex-1 px-3 py-2 bg-panel border border-zinc-800 rounded-lg text-xs text-white focus:outline-none focus:border-red-500/50"
          >
            <option value="Todos">Todos os Níveis</option>
            {Object.entries(COMPLEXITY_LEVELS).map(([level, name]) => (
              <option key={level} value={level}>
                Nível {level} - {name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main List Grid */}
      <div className="space-y-6">
        {Object.keys(groupedTopics).length > 0 ? (
          Object.entries(groupedTopics).map(
            ([subjectName, list], groupIndex) => (
              <details
                key={subjectName}
                className="subject-collection"
                open={
                  groupIndex === 0 ||
                  !!searchQuery.trim() ||
                  selectedArea !== "Todos" ||
                  statusFilter !== "Todos" ||
                  levelFilter !== "Todos"
                }
              >
                <summary>
                  <span className="collection-icon">
                    <BookOpen size={18} />
                  </span>
                  <span>
                    <strong>{subjectName}</strong>
                    <small>{list.length} conteúdos na sua preparação</small>
                  </span>
                  <span className="collection-progress">
                    {list.filter((t) => t.status === "Dominado").length}/
                    {list.length} dominados
                  </span>
                  <ChevronDown size={16} />
                </summary>

                {/* Topics belonging to this Subject */}
                <div className="space-y-2">
                  {list.map((topic) => {
                    const isExpanded = expandedTopicId === topic.id;
                    const currentStatus =
                      statusConfig[topic.status] || statusConfig["Pendente"];
                    const hitRate =
                      topic.questionsSolved && topic.questionsSolved > 0
                        ? Math.round(
                            ((topic.questionsCorrect || 0) /
                              topic.questionsSolved) *
                              100,
                          )
                        : 0;

                    return (
                      <div
                        key={topic.id}
                        className={`rounded-xl border transition-all ${
                          isExpanded
                            ? "bg-panel/90 border-red-500/20 shadow-sm"
                            : "bg-panel/40 border-zinc-800/80 hover:bg-panel/60 hover:border-zinc-700/50"
                        }`}
                      >
                        {/* Topic Header Summary bar */}
                        <div
                          onClick={() => handleExpandTopic(topic)}
                          role="button"
                          tabIndex={0}
                          aria-expanded={isExpanded}
                          aria-label={`Detalhes de ${topic.name}`}
                          onKeyDown={(e) => {
                            if (
                              e.target === e.currentTarget &&
                              (e.key === "Enter" || e.key === " ")
                            ) {
                              e.preventDefault();
                              handleExpandTopic(topic);
                            }
                          }}
                          className="flex flex-col sm:flex-row sm:items-center justify-between p-4 cursor-pointer gap-4"
                        >
                          <div className="flex-1 space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="px-2 py-0.5 rounded text-[9px] font-bold bg-red-600/20 text-red-400 border border-red-500/30">
                                Nível {topic.level || 1}:{" "}
                                {COMPLEXITY_LEVELS[topic.level || 1]}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded text-[9px] font-bold border ${getIncidenceBadgeColor(topic.incidence)}`}
                              >
                                Incidência: {topic.incidence}
                              </span>
                              {topic.questionsSolved &&
                              topic.questionsSolved > 0 ? (
                                <span
                                  className={`px-2 py-0.5 rounded text-[9px] font-bold bg-zinc-800 border border-zinc-700 text-neutral-300`}
                                >
                                  Acerto: {hitRate}%
                                </span>
                              ) : null}
                            </div>
                            <h4 className="font-bold text-white text-sm">
                              {topic.name}
                            </h4>
                          </div>

                          {/* Right side controls on bar */}
                          <div className="flex items-center gap-3 self-stretch sm:self-auto justify-between sm:justify-end border-t border-zinc-800 sm:border-t-0 pt-3 sm:pt-0">
                            {/* Status pill click dropdown blocker */}
                            <div onClick={(e) => e.stopPropagation()}>
                              <select
                                aria-label={`Status de ${topic.name}`}
                                value={topic.status}
                                onChange={(e) =>
                                  handleStatusChange(
                                    topic,
                                    e.target.value as SubjectStatus,
                                  )
                                }
                                className={`px-3 py-1 rounded-full text-xs font-bold border transition focus:outline-none ${currentStatus.bg} ${currentStatus.text} ${currentStatus.border}`}
                              >
                                <option value="Pendente">Não Iniciado</option>
                                <option value="Estudando">Em Estudo</option>
                                <option value="Revisado">Revisado</option>
                                <option value="Dominado">Dominado</option>
                              </select>
                            </div>

                            {isExpanded ? (
                              <ChevronUp className="w-4 h-4 text-neutral-500 hidden sm:block" />
                            ) : (
                              <ChevronDown className="w-4 h-4 text-neutral-500 hidden sm:block" />
                            )}
                          </div>
                        </div>

                        {/* Expanded Section (Notes & Question log) */}
                        {isExpanded && (
                          <div className="p-5 border-t border-zinc-800/80 space-y-5 bg-canvas/40 rounded-b-xl">
                            {detailsError && (
                              <p className="form-error" role="alert">
                                {detailsError}
                              </p>
                            )}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              {/* Notes */}
                              <div className="space-y-3">
                                <div>
                                  <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider flex items-center justify-between mb-1">
                                    <span>Nível de Complexidade (1 a 10)</span>
                                  </label>
                                  <select
                                    value={topic.level || 1}
                                    onChange={(e) =>
                                      onUpdateTopic({
                                        ...topic,
                                        level: Number(e.target.value),
                                      })
                                    }
                                    className="w-full px-3 py-2 bg-panel border border-zinc-800 rounded-lg text-xs text-white focus:outline-none focus:border-red-500 font-bold"
                                  >
                                    {Object.entries(COMPLEXITY_LEVELS).map(
                                      ([lvl, label]) => (
                                        <option key={lvl} value={lvl}>
                                          Nível {lvl}: {label}
                                        </option>
                                      ),
                                    )}
                                  </select>
                                </div>

                                <div className="space-y-1.5">
                                  <label className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider flex items-center gap-1.5">
                                    <Edit2 className="w-3 h-3" /> Suas Notas de
                                    Estudo & Resumos
                                  </label>
                                  <textarea
                                    value={editingNotes}
                                    onChange={(e) =>
                                      setEditingNotes(e.target.value)
                                    }
                                    rows={3}
                                    placeholder="Insira aqui seus resumos, fórmulas cruciais ou lembretes de revisão para fixar a matéria..."
                                    className="w-full px-3 py-2 bg-panel border border-zinc-800 rounded-lg text-xs text-white focus:outline-none focus:border-red-500 resize-none"
                                  />
                                </div>
                              </div>

                              {/* Question statistics tracker */}
                              <div className="space-y-4">
                                <h5 className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider">
                                  Histórico de Questões Resolvidas
                                </h5>

                                <div className="grid grid-cols-2 gap-4">
                                  <div className="space-y-1.5">
                                    <label
                                      className="text-xs text-neutral-400"
                                      htmlFor="subject-field-6"
                                    >
                                      Respondidas
                                    </label>
                                    <input
                                      id="subject-field-6"
                                      type="number"
                                      min="0"
                                      value={editingQuestionsSolved}
                                      onChange={(e) =>
                                        setEditingQuestionsSolved(
                                          Math.max(
                                            0,
                                            parseInt(e.target.value) || 0,
                                          ),
                                        )
                                      }
                                      className="w-full px-3 py-2 bg-panel border border-zinc-800 rounded-lg text-xs text-white focus:outline-none focus:border-red-500"
                                    />
                                  </div>
                                  <div className="space-y-1.5">
                                    <label
                                      className="text-xs text-neutral-400"
                                      htmlFor="subject-field-7"
                                    >
                                      Acertadas
                                    </label>
                                    <input
                                      id="subject-field-7"
                                      type="number"
                                      min="0"
                                      max={editingQuestionsSolved}
                                      value={editingQuestionsCorrect}
                                      onChange={(e) =>
                                        setEditingQuestionsCorrect(
                                          Math.min(
                                            editingQuestionsSolved,
                                            Math.max(
                                              0,
                                              parseInt(e.target.value) || 0,
                                            ),
                                          ),
                                        )
                                      }
                                      className="w-full px-3 py-2 bg-panel border border-zinc-800 rounded-lg text-xs text-white focus:outline-none focus:border-red-500"
                                    />
                                  </div>
                                </div>

                                {editingQuestionsSolved > 0 && (
                                  <div className="p-3.5 rounded-lg bg-panel/60 border border-zinc-800 flex items-center justify-between">
                                    <div>
                                      <div className="text-xs text-neutral-400">
                                        Taxa de Acertos
                                      </div>
                                      <div className="text-lg font-bold text-white">
                                        {Math.round(
                                          (editingQuestionsCorrect /
                                            editingQuestionsSolved) *
                                            100,
                                        )}
                                        %
                                      </div>
                                    </div>
                                    <div className="w-20 bg-zinc-800 h-2 rounded-full overflow-hidden">
                                      <div
                                        className="bg-red-600 h-full rounded-full transition-all duration-300"
                                        style={{
                                          width: `${Math.round((editingQuestionsCorrect / editingQuestionsSolved) * 100)}%`,
                                        }}
                                      ></div>
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Action Footer for expanded card */}
                            <div className="flex flex-col sm:flex-row sm:items-center justify-end gap-4 pt-3 border-t border-zinc-800/80">
                              <div className="flex items-center gap-3 justify-end">
                                <button
                                  onClick={() => {
                                    if (
                                      confirm(
                                        "Tem certeza que deseja excluir esse tópico de estudos?",
                                      )
                                    ) {
                                      onDeleteTopic(topic.id);
                                    }
                                  }}
                                  className="px-3 py-2 text-xs font-semibold text-neutral-500 hover:text-red-500 transition-colors"
                                >
                                  Excluir Tópico
                                </button>
                                <button
                                  onClick={() => handleSaveTopicDetails(topic)}
                                  className="px-4 py-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs transition flex items-center gap-1.5"
                                >
                                  <Save className="w-3.5 h-3.5" /> Salvar
                                  Detalhes
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </details>
            ),
          )
        ) : (
          <div className="p-12 text-center rounded-2xl bg-panel/20 border border-zinc-800 border-dashed space-y-3">
            <Search className="w-8 h-8 text-neutral-500 mx-auto" />
            <h4 className="font-bold text-white text-base">
              Nenhum tópico encontrado
            </h4>
            <p className="text-xs text-neutral-400 max-w-sm mx-auto">
              Tente redefinir os filtros de área ou status, ou pesquise usando
              outros termos.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
