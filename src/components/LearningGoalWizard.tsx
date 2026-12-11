import { useState, type CSSProperties, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, Check, Plus, Trash2 } from "lucide-react";
import { Brand } from "./Brand";
import { metricSourceOptions } from "./MetricConfigurationEditor";
import { GoalSpecificSettings } from "./GoalSpecificSettings";
import { newStudyPlan, weekdays, type Plan } from "../utils/journey";
import { createGoalConfig, templateCatalog, validateGoalConfig, type LearningGoalConfig, type LearningTemplate, type LearningMetric } from "../utils/learningGoals";
import { SUBJECTS_PILLARS_DATA, type SubjectInfo } from "../data/subjectPillarsData";
import { initialStudyTopics } from "../utils/initialStudyData";
import type { StudyArea, StudyTopic } from "../types";
import "./learning-goal-wizard.css";

type Props = {
  templates: LearningTemplate[];
  onCancel: () => void;
  onCreate: (config: LearningGoalConfig, plan: Plan, pillars: SubjectInfo[], topics: StudyTopic[]) => void;
  profileName?: string;
};

const steps = ["Modalidade", "Modelo", "Identidade", "Conhecimento", "Módulos", "Metas", "Confirmar"];
const shortDays = [1, 2, 3, 4, 5, 6, 0];
const defaultWizardPlan = (mode: Plan["mode"]): Plan => ({ ...newStudyPlan(), mode, minutes: [0, 60, 60, 60, 60, 60, 0] });
const blankLevels = () => Array.from({ length: 10 }, (_, index) => ({ level: index + 1, title: `Pilar ${index + 1}`, desc: "", sublevels: [] as string[] }));
const slug = (value: string) => value.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "area";
const uniqueId = (value: string) => `${slug(value)}-${crypto.randomUUID().slice(0, 8)}`;
const makeSubject = (name: string, area: string): SubjectInfo => ({ id: uniqueId(name), name, area: area as StudyArea, iconName: "BookOpen", levels: blankLevels() });
const isEnem = (template: LearningTemplate) => template.id === "enem" && template.mode === "prova";
const copyEnem = () => SUBJECTS_PILLARS_DATA.map((subject) => ({ ...subject, levels: subject.levels.map((level) => ({ ...level, sublevels: [...level.sublevels] })) }));
const copyEnemTopics = () => initialStudyTopics.map((topic) => ({ ...topic, status: "Pendente" as const, level: 1, lastStudyDate: undefined, nextReviewDate: undefined, questionsSolved: undefined, questionsCorrect: undefined, feynmanExplanation: undefined, sublevels: topic.sublevels ? [...topic.sublevels] : undefined }));

export function LearningGoalWizard({ templates, onCancel, onCreate, profileName }: Props) {
  const choices = templates.length ? templates : [...templateCatalog];
  const [step, setStep] = useState(0);
  const [mode, setMode] = useState<LearningTemplate["mode"] | null>(null);
  const [selected, setSelected] = useState<LearningTemplate | null>(null);
  const [config, setConfig] = useState<LearningGoalConfig | null>(null);
  const [plan, setPlan] = useState<Plan>(() => defaultWizardPlan("prova"));
  const [pillars, setPillars] = useState<SubjectInfo[]>([]);
  const [topics, setTopics] = useState<StudyTopic[]>([]);
  const [activeSubject, setActiveSubject] = useState("");
  const [newArea, setNewArea] = useState("");
  const [newSubject, setNewSubject] = useState("");
  const [newContent, setNewContent] = useState<Record<string, string>>({});
  const [newTopic, setNewTopic] = useState("");
  const [dailyMinutes, setDailyMinutes] = useState(60);
  const [error, setError] = useState("");
  const availableModes = [...new Set(choices.map((item) => item.mode))];
  const selectedSubject = pillars.find((item) => item.id === activeSubject) ?? pillars[0];
  const availableAreas = config?.areas ?? [];
  const selectedArea = selectedSubject?.area ?? availableAreas[0]?.label ?? "Geral";

  const patchConfig = (patch: Partial<LearningGoalConfig>) => setConfig((current) => current ? { ...current, ...patch } : current);
  const patchIdentity = (patch: Partial<LearningGoalConfig["identification"]>) => setConfig((current) => current ? { ...current, identification: { ...current.identification, ...patch } } : current);
  const patchPlan = (patch: Partial<Plan>) => setPlan((current) => ({ ...current, ...patch }));
  const patchSubject = (id: string, change: (subject: SubjectInfo) => SubjectInfo) => setPillars((current) => current.map((subject) => subject.id === id ? change(subject) : subject));
  const patchLevel = (subjectId: string, levelNumber: number, patch: Partial<SubjectInfo["levels"][number]>) => patchSubject(subjectId, (subject) => ({ ...subject, levels: subject.levels.map((level) => level.level === levelNumber ? { ...level, ...patch } : level) }));

  function chooseTemplate(template: LearningTemplate) {
    const id = config?.id ?? crypto.randomUUID();
    const defaultPlan = defaultWizardPlan(template.mode);
    const next = { ...createGoalConfig(template.mode, template.id, id, template.label, choices), start: defaultPlan.start };
    setSelected(template);
    setConfig(next);
    setPlan(defaultPlan);
    const nextPillars = isEnem(template) ? copyEnem() : template.pillars?.length
      ? template.pillars.map((subject) => ({ ...subject, id: crypto.randomUUID(), levels: subject.levels.map((level) => ({ ...level, sublevels: [...level.sublevels] })) }))
      : next.areas.map((area) => makeSubject(area.label, area.label));
    setPillars(nextPillars);
    setTopics(isEnem(template) ? copyEnemTopics() : (template.topics ?? []).map((topic) => ({
      id: crypto.randomUUID(), name: topic.name, subjectName: topic.subjectName,
      area: topic.area, incidence: topic.incidence, level: topic.level,
      complexity: topic.complexity, sublevels: topic.sublevels ? [...topic.sublevels] : undefined,
      status: "Pendente" as const, notes: "",
    })));
    setActiveSubject(nextPillars[0]?.id ?? "");
    setError("");
  }

  function addArea() {
    if (!config || !newArea.trim()) return;
    const label = newArea.trim();
    if (config.areas.some((area) => area.label.toLocaleLowerCase() === label.toLocaleLowerCase())) { setError("Esta área já existe."); return; }
    const area = { id: uniqueId(label), label, weight: 1 };
    const subject = makeSubject(label, label);
    patchConfig({ areas: [...config.areas, area] });
    setPillars((current) => [...current, subject]);
    setActiveSubject(subject.id);
    setNewArea("");
    setError("");
  }

  function renameArea(id: string, label: string) {
    if (!config) return;
    const old = config.areas.find((area) => area.id === id);
    if (!old) return;
    patchConfig({ areas: config.areas.map((area) => area.id === id ? { ...area, label } : area) });
    setPillars((current) => current.map((subject) => subject.area === old.label ? { ...subject, area: label as StudyArea } : subject));
    setTopics((current) => current.map((topic) => topic.area === old.label ? { ...topic, area: label as StudyArea } : topic));
  }

  function removeArea(id: string) {
    if (!config || config.areas.length <= 1) return;
    const old = config.areas.find((area) => area.id === id);
    if (!old) return;
    patchConfig({ areas: config.areas.filter((area) => area.id !== id) });
    setPillars((current) => current.filter((subject) => subject.area !== old.label));
    setTopics((current) => current.filter((topic) => topic.area !== old.label));
    setActiveSubject("");
  }

  function addSubject() {
    if (!newSubject.trim()) return;
    const subject = makeSubject(newSubject.trim(), selectedArea);
    setPillars((current) => [...current, subject]);
    setActiveSubject(subject.id);
    setNewSubject("");
  }

  function addTopic() {
    if (!newTopic.trim()) return;
    const topic: StudyTopic = { id: crypto.randomUUID(), name: newTopic.trim(), subjectName: selectedSubject?.name ?? selectedArea, area: selectedArea as StudyArea, incidence: "Média", status: "Pendente", level: 1, complexity: 1, prerequisites: [], sublevels: [] };
    setTopics((current) => [...current, topic]);
    setNewTopic("");
  }

  function patchTopic(id: string, patch: Partial<StudyTopic> & { competences?: string[] }) {
    setTopics((current) => current.map((topic) => topic.id === id ? { ...topic, ...patch } : topic));
  }

  function addMetric(kind: LearningMetric["kind"]) {
    if (!config) return;
    const id = crypto.randomUUID();
    const metric: LearningMetric = kind === "quantitative"
      ? { id, label: "Nova meta", kind, unit: "unidades", direction: "at-least", source: { kind: "manual" }, update: { kind: "manual" } }
      : { id, label: "Novo critério", kind, completion: { kind: "evidence", criterion: "Descreva a evidência de domínio." }, source: { kind: "manual" }, update: { kind: "manual" } };
    patchConfig({ metrics: [...config.metrics, metric] });
  }

  function patchMetric(id: string, patch: Partial<LearningMetric>) {
    if (!config) return;
    patchConfig({ metrics: config.metrics.map((metric) => metric.id === id ? { ...metric, ...patch } as LearningMetric : metric) });
  }

  function patchMetricSourceField(id: string, field: string) {
    const metric = config?.metrics.find((item) => item.id === id);
    if (metric?.source.kind !== "module") return;
    patchMetric(id, { source: { ...metric.source, field } });
  }

  function validateStep(): string | null {
    if (step === 0 && !mode) return "Escolha uma modalidade.";
    if (step === 1 && !selected) return "Escolha um modelo.";
    if (step === 2) {
      if (!config?.identification.name.trim()) return "Dê um nome à sua meta.";
      if (!plan.start || (mode === "prova" && !plan.end) || (plan.end && plan.end < plan.start)) return "Defina um período válido.";
      if (!plan.minutes.some((value) => value > 0)) return "Selecione pelo menos um dia de estudo.";
    }
    if (step === 3 && (!config?.areas.length || config.areas.some((area) => !area.label.trim()) || pillars.some((subject) => !subject.name.trim()))) return "Revise os nomes das áreas e dos pilares.";
    if (step === 5 && config?.metrics.some((metric) => !metric.label.trim() || metric.kind === "quantitative" && !metric.unit.trim() || metric.kind === "qualitative" && !metric.completion.criterion.trim())) return "Complete os rótulos e critérios das metas.";
    if (step === 6 && (!config || !validateGoalConfig(config, choices))) return "Revise a configuração da meta antes de criar.";
    return null;
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = validateStep();
    if (message) { setError(message); return; }
    setError("");
    if (step < 6) { setStep(step + 1); return; }
    if (!config) return;
    const finalConfig: LearningGoalConfig = {
      ...config,
      identification: { ...config.identification, name: config.identification.name.trim(), description: config.identification.description.trim() },
      areas: config.areas.map((area) => ({ ...area, label: area.label.trim() })),
    };
    onCreate(finalConfig, plan, pillars, topics);
  }

  return <div className="learning-goal-wizard" style={{ "--goal-accent": config?.color || "#ed1c2e" } as CSSProperties}>
    <header className="lgw-hero"><Brand /><span>UMA NOVA ASCENSÃO</span><h1>{profileName ? `${profileName}, qual é a próxima conquista?` : "Crie sua próxima conquista."}</h1><p>Transforme sua meta em um caminho de estudo.</p></header>
    <form className="lgw-panel" onSubmit={submit} noValidate>
      <nav className="lgw-progress" aria-label="Etapas da criação">{steps.map((label, index) => <button key={label} type="button" aria-current={step === index ? "step" : undefined} disabled={index > step} onClick={() => { setStep(index); setError(""); }}><span>{index < step ? <Check size={15} /> : index + 1}</span><small>{label}</small></button>)}</nav>
      <div className="lgw-heading"><span>ETAPA {step + 1} DE 7</span><h2>{steps[step]}</h2></div>

      {step === 0 && <div className="lgw-cards">{availableModes.map((item) => <button className="lgw-choice" type="button" key={item} aria-pressed={mode === item} onClick={() => { if (mode !== item) { setMode(item); setSelected(null); setConfig(null); setPillars([]); setTopics([]); } }}><strong>{item === "prova" ? "Preparação para prova" : "Dominar uma habilidade"}</strong><small>{item === "prova" ? "Organize conteúdos e acompanhe resultados de avaliações." : "Evolua por conteúdos, prática e evidências de domínio."}</small></button>)}</div>}

      {step === 1 && <div className="lgw-cards">{choices.filter((item) => item.mode === mode).map((template) => <button className="lgw-choice" type="button" key={template.id} aria-pressed={selected?.id === template.id} onClick={() => chooseTemplate(template)}><strong>{template.label}</strong><small>{isEnem(template) ? "Catálogo ENEM disponível para edição" : "Estrutura inicial editável, sem programa oficial presumido"}</small></button>)}</div>}

      {step === 2 && config && <div className="lgw-fields">
        <label className="lgw-wide">Nome da meta<input required maxLength={90} value={config.identification.name} onChange={(event) => patchIdentity({ name: event.target.value })} placeholder="Ex.: Aprender espanhol" /></label>
        <label className="lgw-wide">Descrição<textarea rows={3} value={config.identification.description} onChange={(event) => patchIdentity({ description: event.target.value })} placeholder="O que significa alcançar esta meta para você?" /></label>
        <label>Ícone<input maxLength={40} value={config.icon} onChange={(event) => patchConfig({ icon: event.target.value })} aria-describedby="lgw-icon-help" /><small id="lgw-icon-help">Nome de um ícone Lucide, por exemplo Mountain ou BookOpen.</small></label>
        <label>Cor<input type="color" value={config.color} onChange={(event) => patchConfig({ color: event.target.value })} /></label>
        <label>Início<input type="date" value={plan.start} onChange={(event) => { patchPlan({ start: event.target.value }); patchConfig({ start: event.target.value }); }} /></label>
        <label>Prazo {mode === "habilidade" ? "(opcional)" : ""}<input type="date" min={plan.start} value={plan.end} onChange={(event) => { patchPlan({ end: event.target.value }); patchConfig({ deadline: event.target.value, ...(config.settings.kind === "exam" ? { settings: { ...config.settings, date: event.target.value } } : {}) }); }} /></label>
        <label>Prioridade<select value={config.priority} onChange={(event) => patchConfig({ priority: Number(event.target.value) })}>{[1, 2, 3, 4, 5].map((value) => <option value={value} key={value}>{value} · {value === 1 ? "Baixa" : value === 5 ? "Muito alta" : ""}</option>)}</select></label>
        <label>Estado<select value={config.status} onChange={(event) => patchConfig({ status: event.target.value as LearningGoalConfig["status"] })}><option value="planned">Planejada</option><option value="active">Ativa</option><option value="paused">Pausada</option><option value="completed">Concluída</option></select></label>
        <fieldset className="lgw-wide lgw-schedule"><legend>Disponibilidade semanal</legend><div className="lgw-days">{shortDays.map((day) => <button key={day} type="button" aria-pressed={plan.minutes[day] > 0} onClick={() => patchPlan({ minutes: plan.minutes.map((value, index) => index === day ? value > 0 ? 0 : dailyMinutes : value) })}>{weekdays[day].slice(0, 3)}</button>)}</div><label>Tempo por dia selecionado <input type="time" value={`${String(Math.floor(dailyMinutes / 60)).padStart(2, "0")}:${String(dailyMinutes % 60).padStart(2, "0")}`} onChange={(event) => { const [hours, minutes] = event.target.value.split(":").map(Number); const value = hours * 60 + minutes; if (value > 0 && value < 1440) { setDailyMinutes(value); patchPlan({ minutes: plan.minutes.map((day) => day > 0 ? value : 0) }); } }} /></label></fieldset>
      </div>}

      {step === 3 && config && <div className="lgw-knowledge">
        <p>Crie suas áreas, matérias e dez níveis de pilares. Os conteúdos e competências podem ser ajustados depois.</p>
        <div className="lgw-area-list">{availableAreas.map((area) => <div key={area.id} className="lgw-area"><label>Área<input value={area.label} onChange={(event) => renameArea(area.id, event.target.value)} /></label><label>Peso<input type="number" min="0" step="0.1" value={area.weight} onChange={(event) => patchConfig({ areas: config.areas.map((item) => item.id === area.id ? { ...item, weight: Number(event.target.value) } : item) })} /></label><button type="button" aria-label={`Remover área ${area.label}`} disabled={availableAreas.length <= 1} onClick={() => removeArea(area.id)}><Trash2 size={16} /></button></div>)}</div>
        <div className="lgw-inline"><input aria-label="Nova área" placeholder="Nova área" value={newArea} onChange={(event) => setNewArea(event.target.value)} /><button type="button" onClick={addArea}><Plus size={16} /> Área</button></div>
        <div className="lgw-knowledge-columns"><aside className="lgw-subjects"><h3>Matérias</h3>{pillars.map((subject) => <button type="button" key={subject.id} aria-current={selectedSubject?.id === subject.id ? "true" : undefined} onClick={() => setActiveSubject(subject.id)}>{subject.name}<small>{subject.area}</small></button>)}<div className="lgw-inline"><input aria-label="Nova matéria" placeholder="Nova matéria" value={newSubject} onChange={(event) => setNewSubject(event.target.value)} /><button type="button" onClick={addSubject}><Plus size={16} /></button></div></aside>
          <section className="lgw-subject-editor">{selectedSubject && <><div className="lgw-fields"><label>Matéria<input value={selectedSubject.name} onChange={(event) => { const name = event.target.value; patchSubject(selectedSubject.id, (subject) => ({ ...subject, name })); setTopics((current) => current.map((topic) => topic.subjectName === selectedSubject.name ? { ...topic, subjectName: name } : topic)); }} /></label><label>Área<select value={selectedSubject.area} onChange={(event) => { const area = event.target.value as StudyArea; patchSubject(selectedSubject.id, (subject) => ({ ...subject, area })); setTopics((current) => current.map((topic) => topic.subjectName === selectedSubject.name ? { ...topic, area } : topic)); }}>{availableAreas.map((area) => <option key={area.id} value={area.label}>{area.label}</option>)}</select></label></div><div className="lgw-levels">{selectedSubject.levels.map((level) => <details key={level.level}><summary>Nível {level.level} · {level.title}</summary><div className="lgw-fields"><label>Título do pilar<input value={level.title} onChange={(event) => patchLevel(selectedSubject.id, level.level, { title: event.target.value })} /></label><label>Descrição<input value={level.desc} onChange={(event) => patchLevel(selectedSubject.id, level.level, { desc: event.target.value })} /></label></div><div className="lgw-chips">{level.sublevels.map((content, index) => <span key={index}><input aria-label={`Subpilar ${index + 1} do nível ${level.level}`} value={content} onChange={(event) => patchLevel(selectedSubject.id, level.level, { sublevels: level.sublevels.map((entry, at) => at === index ? event.target.value : entry) })} /><button type="button" aria-label={`Remover ${content}`} onClick={() => patchLevel(selectedSubject.id, level.level, { sublevels: level.sublevels.filter((_, at) => at !== index) })}>×</button></span>)}</div><div className="lgw-inline"><input aria-label={`Novo conteúdo do nível ${level.level}`} placeholder="Novo conteúdo ou subpilar" value={newContent[`${selectedSubject.id}:${level.level}`] ?? ""} onChange={(event) => setNewContent((current) => ({ ...current, [`${selectedSubject.id}:${level.level}`]: event.target.value }))} /><button type="button" onClick={() => { const key = `${selectedSubject.id}:${level.level}`; const value = newContent[key]?.trim(); if (!value) return; patchLevel(selectedSubject.id, level.level, { sublevels: [...level.sublevels, value] }); setNewContent((current) => ({ ...current, [key]: "" })); }}><Plus size={16} /> Adicionar</button></div></details>)}</div><button className="lgw-text-button" type="button" onClick={() => { setPillars((current) => current.filter((subject) => subject.id !== selectedSubject.id)); setTopics((current) => current.filter((topic) => topic.subjectName !== selectedSubject.name)); setActiveSubject(""); }}>Remover matéria</button></>}</section></div>
        <section className="lgw-topic-editor"><h3>Conteúdos para acompanhar</h3><p>Opcional. O método PAC pode iniciar a partir dos subpilares acima.</p><div className="lgw-inline"><input aria-label="Novo conteúdo para acompanhar" placeholder="Nome do conteúdo" value={newTopic} onChange={(event) => setNewTopic(event.target.value)} /><button type="button" onClick={addTopic}><Plus size={16} /> Conteúdo</button></div>{topics.filter((topic) => topic.subjectName === selectedSubject?.name).map((topic) => { const competences = (topic as StudyTopic & { competences?: string[] }).competences ?? []; return <div className="lgw-topic" key={topic.id}><input aria-label="Nome do conteúdo" value={topic.name} onChange={(event) => patchTopic(topic.id, { name: event.target.value })} /><label>Complexidade<select value={topic.complexity ?? 1} onChange={(event) => patchTopic(topic.id, { complexity: Number(event.target.value) })}>{Array.from({ length: 10 }, (_, index) => <option key={index} value={index + 1}>Nível {index + 1}</option>)}</select></label><label className="lgw-wide">Competências<textarea rows={2} aria-label={`Competências de ${topic.name}`} placeholder="Uma competência por linha" value={competences.join("\n")} onChange={(event) => patchTopic(topic.id, { competences: event.target.value.split("\n").map((value) => value.trim()).filter(Boolean) })} /></label><button type="button" aria-label={`Remover ${topic.name}`} onClick={() => setTopics((current) => current.filter((entry) => entry.id !== topic.id))}><Trash2 size={16} /></button></div>; })}</section>
      </div>}

      {step === 4 && config && <div className="lgw-modules"><p>Escolha os espaços da jornada. A Ascensão Cognitiva e seus ciclos PAC permanecem disponíveis.</p>{Object.entries(config.modules).map(([id, module]) => <label key={id} className="lgw-toggle"><span><strong>{module.label}</strong><small>{id === "method" ? "Método PAC de estudo e validação" : id === "essays" ? "A disponibilidade também depende da permissão da jornada" : ""}</small></span><input type="checkbox" checked={module.enabled} disabled={id === "method"} onChange={(event) => patchConfig({ modules: { ...config.modules, [id]: { ...module, enabled: event.target.checked } } })} /></label>)}</div>}

      {step === 5 && config && <div className="lgw-metrics">
        <p>Defina como você vai reconhecer o progresso. Use uma meta numérica ou uma evidência de domínio.</p>
        <section className="lgw-metric"><GoalSpecificSettings config={config} onChange={(settings) => patchConfig({ settings })} /></section>
        {config.metrics.map((metric) => <div className="lgw-metric" key={metric.id}>
          <div className="lgw-fields">
            <label>Indicador<input value={metric.label} onChange={(event) => patchMetric(metric.id, { label: event.target.value })} /></label>
            <label>Tipo<select value={metric.kind} onChange={(event) => {
              const kind = event.target.value as LearningMetric["kind"];
              const replacement: LearningMetric = kind === "quantitative"
                ? { id: metric.id, label: metric.label, kind, unit: "unidades", direction: "at-least", source: { kind: "manual" }, update: { kind: "manual" } }
                : { id: metric.id, label: metric.label, kind, completion: { kind: "evidence", criterion: "Descreva a evidência necessária." }, source: { kind: "manual" }, update: { kind: "manual" } };
              patchConfig({ metrics: config.metrics.map((item) => item.id === metric.id ? replacement : item) });
            }}><option value="quantitative">Quantitativa</option><option value="qualitative">Qualitativa</option></select></label>
            {metric.kind === "quantitative" ? <>
              <label>Unidade<input value={metric.unit} onChange={(event) => patchMetric(metric.id, { unit: event.target.value })} /></label>
              <label>Valor inicial<input type="number" min="0" step="any" value={metric.initial ?? ""} onChange={(event) => patchMetric(metric.id, { initial: event.target.value ? Number(event.target.value) : undefined })} /></label>
              <label>Alvo<input type="number" min="0" step="any" value={metric.target ?? ""} onChange={(event) => {
                const target = event.target.value ? Number(event.target.value) : undefined;
                patchMetric(metric.id, { target, completion: target === undefined ? undefined : { kind: "threshold", target, direction: metric.direction } });
              }} /></label>
              <label>Direção<select value={metric.direction} onChange={(event) => {
                const direction = event.target.value as "at-least" | "at-most" | "exact";
                patchMetric(metric.id, { direction, completion: metric.target === undefined ? undefined : { kind: "threshold", target: metric.target, direction } });
              }}><option value="at-least">Pelo menos</option><option value="at-most">No máximo</option><option value="exact">Exatamente</option></select></label>
            </> : <>
              <label className="lgw-wide">Critério<textarea rows={2} value={metric.completion.criterion} onChange={(event) => patchMetric(metric.id, { completion: { kind: "evidence", criterion: event.target.value } })} /></label>
              <label className="lgw-wide">Evidência esperada<textarea rows={2} value={metric.evidence ?? ""} onChange={(event) => patchMetric(metric.id, { evidence: event.target.value })} /></label>
            </>}
            <label>Fonte<select value={metric.source.kind === "module" ? metric.source.moduleId : "manual"} onChange={(event) => {
              const selected = metricSourceOptions.find((item) => item.id === event.target.value);
              patchMetric(metric.id, { source: selected ? { kind: "module", moduleId: selected.id, field: selected.fields[0].id } : { kind: "manual" }, update: selected ? { kind: "automatic", aggregation: "latest" } : { kind: "manual" } });
            }}><option value="manual">Registro manual</option>{metric.kind === "quantitative" && metricSourceOptions.filter((item) => config.modules[item.id].enabled).map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
            {metric.source.kind === "module" && <label>Campo de origem<select value={metric.source.field} onChange={(event) => patchMetricSourceField(metric.id, event.target.value)}>{metricSourceOptions.find((item) => item.id === (metric.source.kind === "module" ? metric.source.moduleId : ""))?.fields.map((field) => <option value={field.id} key={field.id}>{field.label}</option>)}</select></label>}
            {metric.source.kind === "module" && <label>Agregação<select value={metric.update.kind === "automatic" ? metric.update.aggregation : "latest"} onChange={(event) => patchMetric(metric.id, { update: { kind: "automatic", aggregation: event.target.value as "latest" | "sum" | "count" | "average" } })}><option value="latest">Último registro</option><option value="sum">Soma</option><option value="count">Contagem</option><option value="average">Média</option></select></label>}
            <label>Prazo do indicador<input type="date" value={metric.deadline ?? ""} onChange={(event) => patchMetric(metric.id, { deadline: event.target.value || undefined })} /></label>
          </div>
          <button className="lgw-text-button" type="button" onClick={() => patchConfig({ metrics: config.metrics.filter((item) => item.id !== metric.id) })}>Remover indicador</button>
        </div>)}
        <div className="lgw-inline"><button type="button" onClick={() => addMetric("quantitative")}><Plus size={16} /> Meta numérica</button><button type="button" onClick={() => addMetric("qualitative")}><Plus size={16} /> Critério qualitativo</button></div>
      </div>}

      {step === 6 && config && <section className="lgw-summary">
        <p>Revise sua jornada antes de criá-la.</p>
        <dl>
          <div><dt>Meta</dt><dd>{config.identification.name}</dd></div>
          <div><dt>Descrição</dt><dd>{config.identification.description || "A definir"}</dd></div>
          <div><dt>Ícone e cor</dt><dd><span className="lgw-color-swatch" style={{ background: config.color }} /> {config.icon} · {config.color}</dd></div>
          <div><dt>Modalidade e modelo</dt><dd>{mode === "prova" ? "Prova" : "Habilidade"} · {selected?.label}</dd></div>
          <div><dt>Período</dt><dd>{plan.start} → {plan.end || "sem prazo definido"}</dd></div>
          <div><dt>Compromisso semanal</dt><dd>{plan.minutes.filter(Boolean).length} dias · {Math.round(plan.minutes.reduce((sum, value) => sum + value, 0) / 60 * 10) / 10} h</dd></div>
          <div><dt>Prioridade e estado</dt><dd>{config.priority}/5 · {config.status}</dd></div>
          <div><dt>Conhecimento</dt><dd>{config.areas.length} áreas · {pillars.length} matérias · {pillars.reduce((sum, subject) => sum + subject.levels.length, 0)} pilares · {topics.length} conteúdos registrados</dd></div>
          <div><dt>Módulos</dt><dd>{Object.values(config.modules).filter((module) => module.enabled).map((module) => module.label).join(", ")}</dd></div>
          <div><dt>Avaliação</dt><dd>{config.settings.kind === "exam" ? `Prova · ${config.settings.scoringUnit ?? "unidade a definir"}` : `Habilidade · ${config.settings.assessmentMethod || "método a definir"}`}</dd></div>
          <div><dt>Metas de avaliação</dt><dd>{config.metrics.map((metric) => metric.kind === "quantitative" ? `${metric.label}${metric.target == null ? "" : `: ${metric.target} ${metric.unit}`}` : metric.label).join(" · ") || "A definir"}</dd></div>
        </dl>
      </section>}

      {error && <p className="lgw-error" role="alert">{error}</p>}
      <footer className="lgw-actions"><button type="button" className="lgw-secondary" onClick={step === 0 ? onCancel : () => { setStep(step - 1); setError(""); }}><ArrowLeft size={17} /> {step === 0 ? "Cancelar" : "Voltar"}</button><button type="submit" className="lgw-primary">{step === 6 ? "Criar meta" : "Continuar"} {step === 6 ? <Check size={17} /> : <ArrowRight size={17} />}</button></footer>
    </form>
  </div>;
}
